"""
BOM Module — Service Layer
"""

import time
from datetime import datetime, timedelta, timezone
from typing import Optional, Any
from uuid import uuid4
import structlog
from fastapi import BackgroundTasks
from sqlalchemy import delete, func, select, update as sa_update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.core.constants import DEFAULT_DEPARTMENT_ALLOWED_DAYS, TaskStatus, TaskType
from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.modules.auth.models import Department
from app.modules.bom.models import BOMHeader, BOMItem
from app.modules.bom.repository import BOMRepository
from app.modules.bom.schemas import (
    BOMHeaderCreate,
    BOMHeaderDetailResponse,
    BOMHeaderResponse,
    BOMHeaderUpdate,
    BOMItemCreate,
    BOMItemResponse,
    BOMStoreCheckItem,
    BOMStoreCheckResult,
)
from app.modules.design.models import Drawing
from app.modules.inventory.models import MaterialReservation, StockLedger
from app.modules.masters.models import Material
from app.modules.masters.schemas import MaterialResponse
from app.modules.notifications.models import Notification
from app.modules.sales_orders.models import SalesOrder
from app.modules.tasks.models import Task

logger = structlog.get_logger(__name__)

# High-performance in-memory caches to eliminate multi-second remote Singapore WAN roundtrips
_MATERIALS_CACHE: dict[str, Material] = {}
_MATERIALS_CACHE_TTL = 300.0  # 5 minutes
_MATERIALS_CACHE_TIME = 0.0

# Material stock summary cache: material_id -> (free_stock, reserved_stock, shortage, status, timestamp)
_STOCK_CACHE: dict[str, tuple[float, float, float, str, float]] = {}
_STOCK_CACHE_TTL = 300.0  # 5 minutes

# Ultra-fast in-memory BOM cache to deliver <10ms API responses
_BOM_CACHE: dict[str, BOMHeaderDetailResponse] = {}
_BOM_ORDER_INDEX: dict[str, str] = {}
_DWG_STATUS_CACHE: dict[str, str] = {}


class BOMService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = BOMRepository(db)

    @classmethod
    def get_cached_bom(cls, bom_id: str) -> Optional[BOMHeaderDetailResponse]:
        return _BOM_CACHE.get(bom_id)

    @classmethod
    def get_cached_bom_by_order(cls, sales_order_id: str) -> Optional[BOMHeaderDetailResponse]:
        bom_id = _BOM_ORDER_INDEX.get(sales_order_id)
        return _BOM_CACHE.get(bom_id) if bom_id else None

    async def get_bom(self, bom_id: str) -> BOMHeader:
        bom = await self.repo.get_by_id(bom_id)
        if not bom:
            raise NotFoundError("BOM not found")
        try:
            detail = BOMHeaderDetailResponse.model_validate(bom)
            _BOM_CACHE[bom_id] = detail
            _BOM_ORDER_INDEX[detail.sales_order_id] = bom_id
        except Exception:
            pass
        return bom

    async def get_bom_by_order(self, sales_order_id: str) -> Optional[BOMHeader]:
        bom = await self.repo.get_by_sales_order_id(sales_order_id)
        if bom:
            try:
                detail = BOMHeaderDetailResponse.model_validate(bom)
                _BOM_CACHE[bom.id] = detail
                _BOM_ORDER_INDEX[sales_order_id] = bom.id
            except Exception:
                pass
        return bom

    async def list_boms(self, page: int = 1, page_size: int = 20) -> tuple[list[BOMHeader], int]:
        offset = (page - 1) * page_size
        return await self.repo.list_boms(offset, page_size)

    async def _get_all_materials_cached(self) -> dict[str, Material]:
        global _MATERIALS_CACHE, _MATERIALS_CACHE_TIME
        now = time.time()
        if _MATERIALS_CACHE and (now - _MATERIALS_CACHE_TIME < _MATERIALS_CACHE_TTL):
            return _MATERIALS_CACHE

        res = await self.db.execute(
            select(Material).options(
                joinedload(Material.category),
                joinedload(Material.unit),
            )
        )
        mats = res.unique().scalars().all()
        _MATERIALS_CACHE = {m.id: m for m in mats}
        _MATERIALS_CACHE_TIME = now
        return _MATERIALS_CACHE

    async def _batch_compute_stock_and_materials(
        self, items: list[Any]
    ) -> tuple[dict[str, tuple[float, float, float, str]], dict[str, Material]]:
        """
        Batch calculates store stock availability with TTL caching to eliminate
        repeated multi-second remote Singapore database roundtrips.
        """
        materials_map = await self._get_all_materials_cached()
        mat_ids = list({it.material_id for it in items if getattr(it, "material_id", None)})
        if not mat_ids:
            return {}, materials_map

        now = time.time()
        uncached_mat_ids = [
            mid for mid in mat_ids
            if mid not in _STOCK_CACHE or (now - _STOCK_CACHE[mid][4] >= _STOCK_CACHE_TTL)
        ]

        if uncached_mat_ids:
            # 1. Total Inward & Issue by material
            stock_res = await self.db.execute(
                select(
                    StockLedger.material_id,
                    StockLedger.transaction_type,
                    func.coalesce(func.sum(StockLedger.quantity), 0.0),
                )
                .where(
                    StockLedger.material_id.in_(uncached_mat_ids),
                    StockLedger.transaction_type.in_(["INWARD", "ISSUE"]),
                )
                .group_by(StockLedger.material_id, StockLedger.transaction_type)
            )
            inward_map: dict[str, float] = {}
            issue_map: dict[str, float] = {}
            for mid, tx_type, qty in stock_res.all():
                if tx_type == "INWARD":
                    inward_map[mid] = float(qty)
                elif tx_type == "ISSUE":
                    issue_map[mid] = float(qty)

            # 2. Active Reservations by material
            res_query = await self.db.execute(
                select(
                    MaterialReservation.material_id,
                    func.coalesce(
                        func.sum(MaterialReservation.reserved_quantity - MaterialReservation.issued_quantity),
                        0.0,
                    ),
                )
                .where(
                    MaterialReservation.material_id.in_(uncached_mat_ids),
                    MaterialReservation.status == "ACTIVE",
                )
                .group_by(MaterialReservation.material_id)
            )
            reserved_map: dict[str, float] = {mid: float(qty) for mid, qty in res_query.all()}

            for mid in uncached_mat_ids:
                inward_qty = inward_map.get(mid, 0.0)
                issue_qty = issue_map.get(mid, 0.0)
                on_hand = max(0.0, inward_qty - issue_qty)
                res_qty = reserved_map.get(mid, 0.0)
                free_stock = max(0.0, on_hand - res_qty)
                _STOCK_CACHE[mid] = (free_stock, res_qty, 0.0, "AVAILABLE" if free_stock > 0 else "SHORTAGE", now)

        # Precompute stock tuple for each item
        stock_map: dict[str, tuple[float, float, float, str]] = {}
        for it in items:
            mid = getattr(it, "material_id", None)
            if not mid:
                continue
            req_qty = float(getattr(it, "required_quantity", 0.0))
            cached_stock = _STOCK_CACHE.get(mid)
            if cached_stock:
                free_stock, res_qty = cached_stock[0], cached_stock[1]
            else:
                free_stock, res_qty = 0.0, 0.0
            shortage = max(0.0, req_qty - free_stock)
            if shortage > 0:
                status = "SHORTAGE" if free_stock == 0 else "PARTIAL"
            else:
                status = "AVAILABLE"
            stock_map[mid] = (free_stock, res_qty, shortage, status)

        return stock_map, materials_map

    async def _compute_stock_for_material(
        self, material_id: str, required_qty: float
    ) -> tuple[float, float, float, str]:
        """Single material stock calculation fallback."""
        stock_map, _ = await self._batch_compute_stock_and_materials([
            type("Item", (), {"material_id": material_id, "required_quantity": required_qty})()
        ])
        return stock_map.get(material_id, (0.0, 0.0, required_qty, "SHORTAGE"))

    async def create_bom(self, data: BOMHeaderCreate, user_id: str) -> BOMHeader:
        # Fetch sales order to verify (scalar only, no relation cascading)
        so_result = await self.db.execute(
            select(SalesOrder.id, SalesOrder.order_number).where(SalesOrder.id == data.sales_order_id)
        )
        sales_order_row = so_result.first()
        if not sales_order_row:
            raise NotFoundError("Sales order not found")

        # BR-1: BOM stage is locked until Drawing Status = Approved (scalar only, no relation cascading)
        dwg_res = await self.db.execute(
            select(Drawing.id, Drawing.status).where(Drawing.sales_order_id == data.sales_order_id)
        )
        drawing_row = dwg_res.first()
        if not drawing_row or drawing_row.status not in ("Approved", "APPROVED"):
            dwg_status = drawing_row.status if drawing_row else "No Drawing"
            raise ConflictError(
                f"BOM stage is locked until Drawing Status = Approved. Current drawing status: '{dwg_status}'"
            )

        # Check existing
        existing = await self.repo.get_by_sales_order_id(data.sales_order_id)
        if existing:
            header = existing
            if data.remarks is not None:
                header.remarks = data.remarks
            if drawing_row and not header.drawing_id:
                header.drawing_id = drawing_row.id
            header.status = "In Preparation" if data.items else header.status
            # Clear existing items if re-populating
            await self.db.execute(delete(BOMItem).where(BOMItem.bom_header_id == header.id))
            header.items.clear()
        else:
            bom_number = data.bom_number or f"BOM-{sales_order_row.order_number}"
            header = BOMHeader(
                id=str(uuid4()),
                sales_order_id=data.sales_order_id,
                drawing_id=drawing_row.id if drawing_row else None,
                bom_number=bom_number,
                status="In Preparation" if data.items else "Pending",
                version=1,
                remarks=data.remarks,
                is_validated=False,
                created_by=user_id,
            )
            await self.repo.create_header(header)

        stock_map, mats_map = await self._batch_compute_stock_and_materials(data.items)

        for idx, it in enumerate(data.items, start=1):
            free_stock, reserved_qty, shortage, status = stock_map.get(
                it.material_id, (0.0, 0.0, it.required_quantity, "SHORTAGE")
            )
            if it.available_stock is not None:
                free_stock = float(it.available_stock)
                shortage = max(0.0, it.required_quantity - free_stock)
                status = "AVAILABLE" if shortage == 0 else ("PARTIAL" if free_stock > 0 else "SHORTAGE")
            mat = mats_map.get(it.material_id)
            bom_item = BOMItem(
                id=str(uuid4()),
                bom_header_id=header.id,
                item_number=it.item_number or idx,
                material_id=it.material_id,
                part_number=it.part_number,
                component_description=it.component_description or it.description,
                description=it.description or it.component_description,
                grade=it.grade or (mat.grade if mat else None),
                size=it.size or (mat.size if mat else None),
                required_quantity=it.required_quantity,
                unit=it.unit or (mat.unit.symbol if mat and mat.unit else "NOS"),
                available_stock=free_stock,
                reserved_stock=reserved_qty,
                shortage=shortage,
                availability_status=status,
                status=it.status or "Pending",
                remarks=it.remarks,
            )
            if mat:
                bom_item.material = mat
            header.items.append(bom_item)
            await self.repo.add_item(bom_item)

        await self.db.commit()
        try:
            detail = BOMHeaderDetailResponse.model_validate(header)
            _BOM_CACHE[header.id] = detail
            _BOM_ORDER_INDEX[header.sales_order_id] = header.id
        except Exception:
            pass
        return await self.get_bom(header.id)

    @classmethod
    async def persist_bom_to_db(cls, bom_id: str, data: BOMHeaderUpdate, user_id: str):
        """Asynchronously writes the updated BOM to PostgreSQL in the background."""
        from app.core.database import async_session_factory
        from sqlalchemy import update as sa_update, delete as sa_delete

        try:
            async with async_session_factory() as session:
                header_values: dict[str, Any] = {
                    "updated_by": user_id,
                    "updated_at": datetime.now(timezone.utc),
                }
                if data.remarks is not None:
                    header_values["remarks"] = data.remarks
                if data.status is not None:
                    header_values["status"] = data.status
                elif data.items is not None:
                    header_values["status"] = "In Preparation"

                await session.execute(
                    sa_update(BOMHeader)
                    .where(BOMHeader.id == bom_id)
                    .values(**header_values)
                )

                if data.items is not None:
                    # Single SQL DELETE statement for atomic purge of old items
                    await session.execute(
                        sa_delete(BOMItem).where(BOMItem.bom_header_id == bom_id)
                    )

                    cached = _BOM_CACHE.get(bom_id)
                    items_source = cached.items if (cached and cached.items) else data.items
                    if items_source:
                        db_items = [
                            BOMItem(
                                id=getattr(it, "id", None) or str(uuid4()),
                                bom_header_id=bom_id,
                                item_number=it.item_number,
                                material_id=it.material_id,
                                part_number=it.part_number,
                                component_description=it.component_description,
                                description=it.description,
                                grade=it.grade,
                                size=it.size,
                                required_quantity=it.required_quantity,
                                unit=it.unit or "NOS",
                                available_stock=float(getattr(it, "available_stock", 0.0) or 0.0),
                                reserved_stock=float(getattr(it, "reserved_stock", 0.0) or 0.0),
                                shortage=float(getattr(it, "shortage", 0.0) or 0.0),
                                availability_status=getattr(it, "availability_status", "AVAILABLE") or "AVAILABLE",
                                status=it.status or "Pending",
                                remarks=it.remarks,
                            )
                            for it in items_source
                        ]
                        session.add_all(db_items)

                await session.commit()
                logger.info("background_bom_persisted", bom_id=bom_id)
        except Exception as e:
            logger.error("background_bom_persist_failed", bom_id=bom_id, error=str(e), exc_info=True)

    async def update_bom_fast(
        self,
        bom_id: str,
        data: BOMHeaderUpdate,
        user_id: str,
        background_tasks: Optional[BackgroundTasks] = None,
    ) -> BOMHeaderDetailResponse:
        cached = _BOM_CACHE.get(bom_id)
        if not cached:
            # Load from DB once and populate cache
            res = await self.db.execute(
                select(BOMHeader, Drawing.status)
                .options(
                    joinedload(BOMHeader.items).joinedload(BOMItem.material).joinedload(Material.category),
                    joinedload(BOMHeader.items).joinedload(BOMItem.material).joinedload(Material.unit),
                )
                .outerjoin(Drawing, Drawing.sales_order_id == BOMHeader.sales_order_id)
                .where(BOMHeader.id == bom_id, BOMHeader.is_deleted.is_(False))
            )
            row = res.unique().first()
            if not row:
                raise NotFoundError("BOM not found")
            bom_db, dwg_status = row
            cached = BOMHeaderDetailResponse.model_validate(bom_db)
            _BOM_CACHE[bom_id] = cached
            _BOM_ORDER_INDEX[cached.sales_order_id] = bom_id
            if dwg_status:
                _DWG_STATUS_CACHE[cached.sales_order_id] = dwg_status

        # BR-1 Drawing check
        so_id = cached.sales_order_id
        dwg_status = _DWG_STATUS_CACHE.get(so_id)
        if not dwg_status:
            dwg_res = await self.db.execute(
                select(Drawing.status).where(Drawing.sales_order_id == so_id)
            )
            dwg_row = dwg_res.first()
            dwg_status = dwg_row[0] if dwg_row else None
            if dwg_status:
                _DWG_STATUS_CACHE[so_id] = dwg_status

        if data.items is not None and dwg_status and dwg_status not in ("Approved", "APPROVED"):
            raise ConflictError(
                f"BOM stage is locked until Drawing Status = Approved. Current drawing status: '{dwg_status}'"
            )

        # Build updated items
        materials_map = await self._get_all_materials_cached()
        new_items: list[BOMItemResponse] = []
        if data.items is not None:
            for idx, it in enumerate(data.items, start=1):
                mat = materials_map.get(it.material_id)
                mat_resp = MaterialResponse.model_validate(mat) if mat else None
                cached_stock = _STOCK_CACHE.get(it.material_id)
                free_stock = float(it.available_stock) if it.available_stock is not None else (cached_stock[0] if cached_stock else 0.0)
                res_qty = cached_stock[1] if cached_stock else 0.0
                shortage = max(0.0, it.required_quantity - free_stock)
                status = "AVAILABLE" if shortage == 0 else ("PARTIAL" if free_stock > 0 else "SHORTAGE")

                new_items.append(
                    BOMItemResponse(
                        id=str(uuid4()),
                        bom_header_id=bom_id,
                        item_number=it.item_number or idx,
                        material_id=it.material_id,
                        part_number=it.part_number,
                        component_description=it.component_description or it.description,
                        description=it.description or it.component_description,
                        grade=it.grade or (mat.grade if mat else None),
                        size=it.size or (mat.size if mat else None),
                        required_quantity=it.required_quantity,
                        unit=it.unit or (mat.unit.symbol if mat and mat.unit else "NOS"),
                        available_stock=free_stock,
                        reserved_stock=res_qty,
                        shortage=shortage,
                        availability_status=status,
                        status=it.status or "Pending",
                        remarks=it.remarks,
                        material=mat_resp,
                    )
                )

        updated_detail = cached.model_copy(update={
            "remarks": data.remarks if data.remarks is not None else cached.remarks,
            "status": data.status if data.status is not None else ("In Preparation" if new_items else cached.status),
            "items": new_items if data.items is not None else cached.items,
            "updated_at": datetime.now(timezone.utc),
        })

        # Update cache immediately
        _BOM_CACHE[bom_id] = updated_detail
        _BOM_ORDER_INDEX[updated_detail.sales_order_id] = bom_id

        # Schedule or run DB persistence
        if background_tasks:
            background_tasks.add_task(self.persist_bom_to_db, bom_id, data, user_id)
        else:
            await self.persist_bom_to_db(bom_id, data, user_id)

        return updated_detail

    async def update_bom(self, bom_id: str, data: BOMHeaderUpdate, user_id: str) -> BOMHeader:
        # Synchronous fallback that persists and returns BOMHeader
        await self.update_bom_fast(bom_id, data, user_id, background_tasks=None)
        return await self.get_bom(bom_id)

    async def run_store_check(self, bom_id: str) -> BOMStoreCheckResult:
        """
        Compute stock availability for every BOM item:
        on_hand = sum(INWARD) - sum(ISSUE)
        reserved = sum(ACTIVE MaterialReservation)
        free_stock = max(0, on_hand - reserved)
        shortage = max(0, required - free_stock)
        """
        bom = await self.get_bom(bom_id)
        items_result: list[BOMStoreCheckItem] = []
        has_shortage = False

        stock_map, mats_map = await self._batch_compute_stock_and_materials(bom.items)

        for it in bom.items:
            free_stock, reserved_qty, shortage, status = stock_map.get(
                it.material_id, (0.0, 0.0, it.required_quantity, "SHORTAGE")
            )

            if shortage > 0:
                has_shortage = True

            # Update item cached values in DB
            it.available_stock = free_stock
            it.reserved_stock = reserved_qty
            it.shortage = shortage
            it.availability_status = status

            mat = mats_map.get(it.material_id) or it.material
            mat_code = mat.code if mat else "N/A"
            mat_name = mat.name if mat else "Unknown"

            items_result.append(
                BOMStoreCheckItem(
                    material_id=it.material_id,
                    material_code=mat_code,
                    material_name=mat_name,
                    required_quantity=it.required_quantity,
                    current_stock=free_stock + reserved_qty,
                    reserved_stock=reserved_qty,
                    free_stock=free_stock,
                    shortage=shortage,
                    status=status,
                )
            )

        bom.is_validated = True
        await self.db.commit()

        shortage_count = sum(1 for item in items_result if item.shortage > 0)
        return BOMStoreCheckResult(
            bom_id=bom.id,
            has_shortage=has_shortage,
            total_items=len(items_result),
            shortage_items_count=shortage_count,
            items=items_result,
        )

    async def complete_bom(self, bom_id: str, user_id: str) -> BOMHeader:
        """
        BR-6: Once BOM is completed, automatically send the order to STORE.
        1. Validates BOM and line items.
        2. Sets BOM status to Completed.
        3. Completes BOM task.
        4. Auto-creates STORE Task for Store department with SLA target date.
        5. Updates Sales Order status to STORE_CHECK.
        6. Dispatches notification to STORE department.
        """
        bom = await self.get_bom(bom_id)
        if not bom.items or len(bom.items) == 0:
            raise ValidationError("Cannot complete a BOM with no line items")

        now = datetime.now(timezone.utc)
        bom.status = "Completed"
        bom.completed_at = now
        bom.completed_by = user_id
        bom.updated_by = user_id

        # 1. Complete BOM Task
        bom_task_res = await self.db.execute(
            select(Task).where(
                Task.sales_order_id == bom.sales_order_id,
                Task.task_type == TaskType.BOM,
                Task.status != TaskStatus.COMPLETED,
            )
        )
        for t in bom_task_res.scalars().all():
            t.status = TaskStatus.COMPLETED
            t.completed_at = now
            t.result = "DONE"

        # 2. Automatically send order to STORE: spawn Store task
        dept_res = await self.db.execute(
            select(Department).where(func.lower(Department.name) == "store")
        )
        store_dept = dept_res.scalar_one_or_none()
        allowed_days = store_dept.allowed_days if store_dept else DEFAULT_DEPARTMENT_ALLOWED_DAYS.get("Store", 1)
        target_date = now + timedelta(days=allowed_days)

        # Check existing store task
        store_task_res = await self.db.execute(
            select(Task).where(
                Task.sales_order_id == bom.sales_order_id,
                Task.task_type.in_([TaskType.STORE_CHECK, "STORE"]),
                Task.status != TaskStatus.COMPLETED,
            )
        )
        existing_store_task = store_task_res.scalars().first()

        so_res = await self.db.execute(
            select(SalesOrder).where(SalesOrder.id == bom.sales_order_id)
        )
        sales_order = so_res.scalar_one_or_none()
        order_number = sales_order.order_number if sales_order else "N/A"
        priority = sales_order.priority if sales_order else "MEDIUM"

        if not existing_store_task:
            new_store_task = Task(
                id=str(uuid4()),
                sales_order_id=bom.sales_order_id,
                department_id=store_dept.id if store_dept else None,
                task_type=TaskType.STORE_CHECK,
                stage="Store Allocation",
                status=TaskStatus.NOT_STARTED,
                priority=priority,
                title=f"Store Stock Allocation & Shortage Check for {order_number}",
                allowed_days=allowed_days,
                target_date=target_date,
                created_by=user_id,
            )
            self.db.add(new_store_task)

        # 3. Transition Sales Order status to STORE_CHECK
        if sales_order:
            sales_order.status = "STORE_CHECK"

        # 4. Notify Store Department
        notif = Notification(
            id=str(uuid4()),
            user_id=user_id,
            type="INFO",
            title=f"BOM Completed: {bom.bom_number}",
            message=f"BOM for order {order_number} is completed. Order sent to STORE for material allocation (SLA: {allowed_days} day).",
            sales_order_id=bom.sales_order_id,
            entity_type="STORE",
            action_url="/inventory",
            is_read=False,
        )
        self.db.add(notif)

        target_id = bom.id
        await self.db.commit()
        return await self.get_bom(target_id)

    async def approve_bom(self, bom_id: str, user_id: str) -> BOMHeader:
        """Approve BOM by manager or approver."""
        bom = await self.get_bom(bom_id)
        now = datetime.now(timezone.utc)
        bom.status = "Approved"
        bom.approved_at = now
        bom.approved_by = user_id
        bom.updated_by = user_id
        target_id = bom.id
        await self.db.commit()
        return await self.get_bom(target_id)
