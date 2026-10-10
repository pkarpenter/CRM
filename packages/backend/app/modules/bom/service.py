"""
BOM Module — Service Layer
"""

from datetime import datetime, timedelta, timezone
from typing import Optional
from uuid import uuid4
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants import DEFAULT_DEPARTMENT_ALLOWED_DAYS, TaskStatus, TaskType
from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.modules.auth.models import Department
from app.modules.bom.models import BOMHeader, BOMItem
from app.modules.bom.repository import BOMRepository
from app.modules.bom.schemas import (
    BOMHeaderCreate,
    BOMHeaderUpdate,
    BOMItemCreate,
    BOMStoreCheckItem,
    BOMStoreCheckResult,
)
from app.modules.design.models import Drawing
from app.modules.inventory.models import MaterialReservation, StockLedger
from app.modules.masters.models import Material
from app.modules.notifications.models import Notification
from app.modules.sales_orders.models import SalesOrder
from app.modules.tasks.models import Task


class BOMService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = BOMRepository(db)

    async def get_bom(self, bom_id: str) -> BOMHeader:
        bom = await self.repo.get_by_id(bom_id)
        if not bom:
            raise NotFoundError("BOM not found")
        return bom

    async def get_bom_by_order(self, sales_order_id: str) -> Optional[BOMHeader]:
        return await self.repo.get_by_sales_order_id(sales_order_id)

    async def list_boms(self, page: int = 1, page_size: int = 20) -> tuple[list[BOMHeader], int]:
        offset = (page - 1) * page_size
        return await self.repo.list_boms(offset, page_size)

    async def _compute_stock_for_material(
        self, material_id: str, required_qty: float
    ) -> tuple[float, float, float, str]:
        """
        Calculates store stock availability dynamically from StockLedger and MaterialReservation.
        Returns: (free_stock, reserved_qty, shortage, status)
        """
        # 1. Total Inward
        inward_res = await self.db.execute(
            select(func.coalesce(func.sum(StockLedger.quantity), 0.0)).where(
                StockLedger.material_id == material_id,
                StockLedger.transaction_type == "INWARD",
            )
        )
        inward_qty = float(inward_res.scalar_one())

        # 2. Total Issue
        issue_res = await self.db.execute(
            select(func.coalesce(func.sum(StockLedger.quantity), 0.0)).where(
                StockLedger.material_id == material_id,
                StockLedger.transaction_type == "ISSUE",
            )
        )
        issue_qty = float(issue_res.scalar_one())
        on_hand = max(0.0, inward_qty - issue_qty)

        # 3. Active Reservations
        res_query = await self.db.execute(
            select(
                func.coalesce(
                    func.sum(MaterialReservation.reserved_quantity - MaterialReservation.issued_quantity),
                    0.0,
                )
            ).where(
                MaterialReservation.material_id == material_id,
                MaterialReservation.status == "ACTIVE",
            )
        )
        reserved_qty = float(res_query.scalar_one())

        free_stock = max(0.0, on_hand - reserved_qty)
        shortage = max(0.0, required_qty - free_stock)

        if shortage > 0:
            status = "SHORTAGE" if free_stock == 0 else "PARTIAL"
        else:
            status = "AVAILABLE"

        return free_stock, reserved_qty, shortage, status

    async def create_bom(self, data: BOMHeaderCreate, user_id: str) -> BOMHeader:
        # Fetch sales order to verify
        so_result = await self.db.execute(
            select(SalesOrder).where(SalesOrder.id == data.sales_order_id)
        )
        sales_order = so_result.scalar_one_or_none()
        if not sales_order:
            raise NotFoundError("Sales order not found")

        # BR-1: BOM stage is locked until Drawing Status = Approved
        dwg_res = await self.db.execute(
            select(Drawing).where(Drawing.sales_order_id == data.sales_order_id)
        )
        drawing = dwg_res.scalars().first()
        if not drawing or drawing.status not in ("Approved", "APPROVED"):
            dwg_status = drawing.status if drawing else "No Drawing"
            raise ConflictError(
                f"BOM stage is locked until Drawing Status = Approved. Current drawing status: '{dwg_status}'"
            )

        # Check existing
        existing = await self.repo.get_by_sales_order_id(data.sales_order_id)
        if existing:
            # If an empty pending header was auto-created by drawing approval, populate it
            if existing.status == "Pending" and (not existing.items or len(existing.items) == 0):
                header = existing
                if data.remarks:
                    header.remarks = data.remarks
                if drawing and not header.drawing_id:
                    header.drawing_id = drawing.id
                header.status = "In Preparation" if data.items else "Pending"
            else:
                raise ConflictError("A BOM already exists for this sales order")
        else:
            bom_number = data.bom_number or f"BOM-{sales_order.order_number}"
            header = BOMHeader(
                id=str(uuid4()),
                sales_order_id=data.sales_order_id,
                drawing_id=drawing.id if drawing else None,
                bom_number=bom_number,
                status="In Preparation" if data.items else "Pending",
                version=1,
                remarks=data.remarks,
                is_validated=False,
                created_by=user_id,
            )
            await self.repo.create_header(header)


        for idx, it in enumerate(data.items, start=1):
            free_stock, reserved_qty, shortage, status = await self._compute_stock_for_material(
                it.material_id, it.required_quantity
            )
            mat = await self.db.get(Material, it.material_id)
            bom_item = BOMItem(
                id=str(uuid4()),
                bom_header_id=header.id,
                item_number=it.item_number or idx,
                material_id=it.material_id,
                part_number=it.part_number,
                component_description=it.component_description or it.description,
                description=it.description or it.component_description,
                grade=it.grade,
                size=it.size,
                required_quantity=it.required_quantity,
                unit=it.unit or "NOS",
                available_stock=free_stock,
                reserved_stock=reserved_qty,
                shortage=shortage,
                availability_status=status,
                remarks=it.remarks,
                material=mat,
            )
            header.items.append(bom_item)
            await self.repo.add_item(bom_item)

        bom_id = header.id
        await self.db.commit()
        return await self.get_bom(bom_id)

    async def update_bom(self, bom_id: str, data: BOMHeaderUpdate, user_id: str) -> BOMHeader:
        bom = await self.get_bom(bom_id)

        # Verify Drawing is Approved if updating items
        if data.items is not None:
            dwg_res = await self.db.execute(
                select(Drawing).where(Drawing.sales_order_id == bom.sales_order_id)
            )
            drawing = dwg_res.scalars().first()
            if not drawing or drawing.status not in ("Approved", "APPROVED"):
                dwg_status = drawing.status if drawing else "No Drawing"
                raise ConflictError(
                    f"BOM stage is locked until Drawing Status = Approved. Current drawing status: '{dwg_status}'"
                )

            # Clear existing items and re-populate
            await self.db.execute(delete(BOMItem).where(BOMItem.bom_header_id == bom.id))
            bom.items.clear()

            for idx, it in enumerate(data.items, start=1):
                free_stock, reserved_qty, shortage, status = await self._compute_stock_for_material(
                    it.material_id, it.required_quantity
                )
                mat = await self.db.get(Material, it.material_id)
                bom_item = BOMItem(
                    id=str(uuid4()),
                    bom_header_id=bom.id,
                    item_number=it.item_number or idx,
                    material_id=it.material_id,
                    part_number=it.part_number,
                    component_description=it.component_description or it.description,
                    description=it.description or it.component_description,
                    grade=it.grade,
                    size=it.size,
                    required_quantity=it.required_quantity,
                    unit=it.unit or "NOS",
                    available_stock=free_stock,
                    reserved_stock=reserved_qty,
                    shortage=shortage,
                    availability_status=status,
                    remarks=it.remarks,
                    material=mat,
                )
                bom.items.append(bom_item)
                self.db.add(bom_item)

            if bom.status == "Pending":
                bom.status = "In Preparation"

        if data.remarks is not None:
            bom.remarks = data.remarks
        if data.status is not None:
            bom.status = data.status

        bom.updated_by = user_id
        target_id = bom.id
        await self.db.commit()
        return await self.get_bom(target_id)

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

        for it in bom.items:
            free_stock, reserved_qty, shortage, status = await self._compute_stock_for_material(
                it.material_id, it.required_quantity
            )

            if shortage > 0:
                has_shortage = True

            # Update item cached values in DB
            it.available_stock = free_stock
            it.reserved_stock = reserved_qty
            it.shortage = shortage
            it.availability_status = status

            mat_code = it.material.code if it.material else "N/A"
            mat_name = it.material.name if it.material else "Unknown"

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

        order_number = bom.sales_order.order_number if bom.sales_order else "N/A"
        if not existing_store_task:
            new_store_task = Task(
                id=str(uuid4()),
                sales_order_id=bom.sales_order_id,
                department_id=store_dept.id if store_dept else None,
                task_type=TaskType.STORE_CHECK,
                stage="Store Allocation",
                status=TaskStatus.NOT_STARTED,
                priority=bom.sales_order.priority if bom.sales_order else "MEDIUM",
                title=f"Store Stock Allocation & Shortage Check for {order_number}",
                allowed_days=allowed_days,
                target_date=target_date,
                created_by=user_id,
            )
            self.db.add(new_store_task)

        # 3. Transition Sales Order status to STORE_CHECK
        if bom.sales_order:
            bom.sales_order.status = "STORE_CHECK"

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
