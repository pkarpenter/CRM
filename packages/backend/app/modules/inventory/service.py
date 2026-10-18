"""
Inventory Module — Service Layer
"""

from datetime import datetime, timedelta, timezone
from typing import Optional
from uuid import uuid4
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.constants import DEFAULT_DEPARTMENT_ALLOWED_DAYS, TaskStatus, TaskType
from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.modules.auth.models import Department
from app.modules.inventory.models import (
    MaterialIssue,
    MaterialReceipt,
    MaterialReservation,
    StockLedger,
    StoreCheck,
    StoreCheckItem,
)
from app.modules.inventory.repository import InventoryRepository
from app.modules.inventory.schemas import (
    MaterialIssueCreate,
    MaterialReceiptCreate,
    MaterialReservationCreate,
    StockLedgerCreate,
    StockSummaryResponse,
)
from app.modules.masters.models import Material, MaterialCategory, Unit
from app.modules.bom.models import BOMHeader, BOMItem
from app.modules.purchase.models import PurchaseRequirement, PurchaseRequirementItem, PurchaseRequirementStatusHistory
from app.modules.purchase.service import PurchaseService
from app.modules.sales_orders.models import SalesOrder
from app.modules.tasks.models import Task
from app.modules.notifications.models import Notification
from app.modules.audit_logs.models import AuditLog


class InventoryService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = InventoryRepository(db)

    async def get_stock_summary(
        self,
        page: int = 1,
        page_size: int = 20,
        search: Optional[str] = None,
        category_id: Optional[str] = None,
    ) -> tuple[list[StockSummaryResponse], int]:
        query = (
            select(Material)
            .options(selectinload(Material.category), selectinload(Material.unit))
            .where(Material.is_deleted.is_(False))
        )
        if category_id:
            query = query.where(Material.category_id == category_id)
        if search:
            pat = f"%{search.lower()}%"
            query = query.where(Material.name.ilike(pat) | Material.code.ilike(pat))

        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        offset = (page - 1) * page_size
        result = await self.db.execute(query.order_by(Material.name.asc()).offset(offset).limit(page_size))
        materials = list(result.scalars().all())

        summaries: list[StockSummaryResponse] = []
        for mat in materials:
            # Total inward
            inward_q = await self.db.execute(
                select(func.coalesce(func.sum(StockLedger.quantity), 0.0)).where(
                    StockLedger.material_id == mat.id,
                    StockLedger.transaction_type == "INWARD",
                )
            )
            tot_inward = float(inward_q.scalar_one())

            # Total issued
            issue_q = await self.db.execute(
                select(func.coalesce(func.sum(StockLedger.quantity), 0.0)).where(
                    StockLedger.material_id == mat.id,
                    StockLedger.transaction_type == "ISSUE",
                )
            )
            tot_issued = float(issue_q.scalar_one())

            on_hand = max(0.0, tot_inward - tot_issued)

            # Reserved
            res_q = await self.db.execute(
                select(func.coalesce(func.sum(MaterialReservation.reserved_quantity - MaterialReservation.issued_quantity), 0.0)).where(
                    MaterialReservation.material_id == mat.id,
                    MaterialReservation.status == "ACTIVE",
                )
            )
            reserved = float(res_q.scalar_one())
            free_stock = max(0.0, on_hand - reserved)

            # Sales Orders holding reservations for this material
            res_so_query = await self.db.execute(
                select(SalesOrder.order_number)
                .join(MaterialReservation, MaterialReservation.sales_order_id == SalesOrder.id)
                .where(
                    MaterialReservation.material_id == mat.id,
                    MaterialReservation.status == "ACTIVE",
                )
                .distinct()
            )
            reserved_orders = [row for row in res_so_query.scalars().all() if row]

            summaries.append(
                StockSummaryResponse(
                    material_id=mat.id,
                    material_code=mat.code,
                    material_name=mat.name,
                    category_name=mat.category.display_name if mat.category else None,
                    unit_symbol=mat.unit.symbol if mat.unit else None,
                    total_received=tot_inward,
                    total_issued=tot_issued,
                    on_hand_stock=on_hand,
                    reserved_stock=reserved,
                    free_stock=free_stock,
                    minimum_stock=mat.minimum_stock,
                    reorder_level=mat.reorder_level,
                    is_low_stock=(free_stock < mat.minimum_stock),
                    reserved_orders=reserved_orders,
                )
            )

        return summaries, total

    async def record_receipt(self, data: MaterialReceiptCreate, user_id: str) -> MaterialReceipt:
        now = datetime.now(timezone.utc)
        seq_count = (await self.db.execute(select(func.count(MaterialReceipt.id)))).scalar_one()
        receipt_number = f"MR-{now.year}-{seq_count + 1:04d}"

        receipt = MaterialReceipt(
            id=str(uuid4()),
            receipt_number=receipt_number,
            purchase_order_id=data.purchase_order_id,
            supplier_id=data.supplier_id,
            material_id=data.material_id,
            warehouse_id=data.warehouse_id,
            quantity=data.quantity,
            unit=data.unit,
            received_date=now,
            received_by=user_id,
            batch_number=data.batch_number,
            invoice_number=data.invoice_number,
            qc_status="APPROVED",
            remarks=data.remarks,
            created_by=user_id,
        )
        await self.repo.create_receipt(receipt)

        # Ledger inward
        ledger = StockLedger(
            id=str(uuid4()),
            material_id=data.material_id,
            warehouse_id=data.warehouse_id,
            transaction_type="INWARD",
            quantity=data.quantity,
            unit=data.unit,
            transaction_date=now,
            reference_type="material_receipt",
            reference_id=receipt.id,
            batch_number=data.batch_number,
            remarks=data.remarks,
            created_by=user_id,
        )
        await self.repo.add_ledger_entry(ledger)

        # Audit Log
        audit = AuditLog(
            id=str(uuid4()),
            user_id=user_id,
            entity_type="MATERIAL_RECEIPT",
            entity_id=receipt.id,
            action="CREATE",
            timestamp=now,
            details=f"Goods Inward Receipt {receipt.receipt_number} recorded for material {data.material_id} ({data.quantity} {data.unit})",
        )
        self.db.add(audit)
        await self.db.commit()
        return receipt

    async def record_issue(self, data: MaterialIssueCreate, user_id: str) -> MaterialIssue:
        now = datetime.now(timezone.utc)

        # Check stock availability
        inward_q = await self.db.execute(
            select(func.coalesce(func.sum(StockLedger.quantity), 0.0)).where(
                StockLedger.material_id == data.material_id,
                StockLedger.transaction_type == "INWARD",
            )
        )
        tot_inward = float(inward_q.scalar_one())

        issue_q = await self.db.execute(
            select(func.coalesce(func.sum(StockLedger.quantity), 0.0)).where(
                StockLedger.material_id == data.material_id,
                StockLedger.transaction_type == "ISSUE",
            )
        )
        tot_issued = float(issue_q.scalar_one())
        on_hand = tot_inward - tot_issued

        if data.quantity > on_hand:
            raise ValidationError(f"Insufficient stock on hand ({on_hand}) to issue {data.quantity}")

        seq_count = (await self.db.execute(select(func.count(MaterialIssue.id)))).scalar_one()
        issue_number = f"MI-{now.year}-{seq_count + 1:04d}"

        issue = MaterialIssue(
            id=str(uuid4()),
            issue_number=issue_number,
            sales_order_id=data.sales_order_id,
            material_id=data.material_id,
            warehouse_id=data.warehouse_id,
            reservation_id=data.reservation_id,
            quantity=data.quantity,
            unit=data.unit,
            issued_date=now,
            issued_by=user_id,
            issued_to=data.issued_to,
            remarks=data.remarks,
            created_by=user_id,
        )
        await self.repo.create_issue(issue)

        # Ledger issue
        ledger = StockLedger(
            id=str(uuid4()),
            material_id=data.material_id,
            warehouse_id=data.warehouse_id,
            transaction_type="ISSUE",
            quantity=data.quantity,
            unit=data.unit,
            transaction_date=now,
            reference_type="material_issue",
            reference_id=issue.id,
            remarks=data.remarks,
            created_by=user_id,
        )
        await self.repo.add_ledger_entry(ledger)

        # Update reservation if linked
        if data.reservation_id:
            res = await self.repo.get_reservation(data.reservation_id)
            if res:
                res.issued_quantity += data.quantity
                if res.issued_quantity >= res.reserved_quantity:
                    res.status = "FULFILLED"

        # Audit Log
        audit = AuditLog(
            id=str(uuid4()),
            user_id=user_id,
            entity_type="MATERIAL_ISSUE",
            entity_id=issue.id,
            action="CREATE",
            timestamp=now,
            details=f"Material Issue {issue.issue_number} to production ({data.quantity} {data.unit})",
        )
        self.db.add(audit)
        await self.db.commit()
        return issue

    async def create_reservation(self, data: MaterialReservationCreate, user_id: str) -> MaterialReservation:
        res = MaterialReservation(
            id=str(uuid4()),
            material_id=data.material_id,
            sales_order_id=data.sales_order_id,
            bom_item_id=data.bom_item_id,
            warehouse_id=data.warehouse_id,
            reserved_quantity=data.reserved_quantity,
            issued_quantity=0.0,
            status="ACTIVE",
            remarks=data.remarks,
            created_by=user_id,
        )
        await self.repo.create_reservation(res)

        # Audit Log
        audit = AuditLog(
            id=str(uuid4()),
            user_id=user_id,
            entity_type="MATERIAL_RESERVATION",
            entity_id=res.id,
            action="CREATE",
            timestamp=datetime.now(timezone.utc),
            details=f"Material reservation created for SO {data.sales_order_id} ({data.reserved_quantity} units)",
        )
        self.db.add(audit)
        await self.db.commit()
        return res

    async def cancel_reservation(self, reservation_id: str, user_id: str) -> MaterialReservation:
        """Cancel an active reservation and log unreserve transaction."""
        res = await self.repo.get_reservation(reservation_id)
        if not res:
            raise NotFoundError("Material reservation not found")
        if res.status != "ACTIVE":
            raise ConflictError(f"Cannot cancel reservation in status '{res.status}'")

        now = datetime.now(timezone.utc)
        res.status = "CANCELLED"
        res.updated_by = user_id
        res.updated_at = now

        # Record UNRESERVE in ledger
        unreserve_qty = max(0.0, res.reserved_quantity - res.issued_quantity)
        if unreserve_qty > 0:
            ledger = StockLedger(
                id=str(uuid4()),
                material_id=res.material_id,
                warehouse_id=res.warehouse_id,
                transaction_type="UNRESERVE",
                quantity=unreserve_qty,
                unit="NOS",
                transaction_date=now,
                reference_type="material_reservation",
                reference_id=res.id,
                remarks=f"Reservation cancelled for SO {res.sales_order_id[:8]}",
                created_by=user_id,
            )
            self.db.add(ledger)

        # Audit Log
        audit = AuditLog(
            id=str(uuid4()),
            user_id=user_id,
            entity_type="MATERIAL_RESERVATION",
            entity_id=res.id,
            action="DELETE",
            old_value="ACTIVE",
            new_value="CANCELLED",
            timestamp=now,
            details=f"Material reservation cancelled for SO {res.sales_order_id}",
        )
        self.db.add(audit)
        await self.db.commit()
        return res

    async def list_ledger(
        self,
        material_id: Optional[str] = None,
        warehouse_id: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ):
        offset = (page - 1) * page_size
        return await self.repo.list_ledger(material_id, warehouse_id, offset, page_size)

    async def list_receipts(self, material_id: Optional[str] = None, page: int = 1, page_size: int = 20):
        offset = (page - 1) * page_size
        return await self.repo.list_receipts(material_id, offset, page_size)

    async def list_issues(
        self,
        sales_order_id: Optional[str] = None,
        material_id: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ):
        offset = (page - 1) * page_size
        return await self.repo.list_issues(sales_order_id, material_id, offset, page_size)

    async def list_reservations(
        self,
        sales_order_id: Optional[str] = None,
        material_id: Optional[str] = None,
        status: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ):
        offset = (page - 1) * page_size
        return await self.repo.list_reservations(sales_order_id, material_id, status, offset, page_size)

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
            status = "NOT_AVAILABLE" if free_stock == 0 else "PARTIALLY_AVAILABLE"
        else:
            status = "AVAILABLE"

        return free_stock, reserved_qty, shortage, status


class StoreCheckService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = InventoryRepository(db)
        self.inventory_service = InventoryService(db)

    async def _get_bom_with_items(self, bom_id: str) -> BOMHeader:
        result = await self.db.execute(
            select(BOMHeader).options(selectinload(BOMHeader.items).selectinload(BOMItem.material)).where(BOMHeader.id == bom_id)
        )
        bom = result.scalar_one_or_none()
        if not bom:
            raise NotFoundError("BOM not found")
        return bom

    async def _get_store_check(self, store_check_id: str) -> StoreCheck:
        result = await self.db.execute(
            select(StoreCheck).options(
                selectinload(StoreCheck.items).selectinload(StoreCheckItem.material),
                selectinload(StoreCheck.items).selectinload(StoreCheckItem.bom_item),
                selectinload(StoreCheck.sales_order).selectinload(SalesOrder.customer),
                selectinload(StoreCheck.bom_header),
            ).where(StoreCheck.id == store_check_id)
        )
        sc = result.scalar_one_or_none()
        if not sc:
            raise NotFoundError("Store check not found")
        return sc

    async def get_store_check_by_bom(self, bom_id: str) -> Optional[StoreCheck]:
        result = await self.db.execute(
            select(StoreCheck).options(
                selectinload(StoreCheck.items).selectinload(StoreCheckItem.material),
                selectinload(StoreCheck.items).selectinload(StoreCheckItem.bom_item),
                selectinload(StoreCheck.sales_order).selectinload(SalesOrder.customer),
                selectinload(StoreCheck.bom_header),
            ).where(StoreCheck.bom_header_id == bom_id).order_by(StoreCheck.created_at.desc())
        )
        return result.scalars().first()

    async def get_store_check_by_order(self, sales_order_id: str) -> Optional[StoreCheck]:
        result = await self.db.execute(
            select(StoreCheck).options(
                selectinload(StoreCheck.items).selectinload(StoreCheckItem.material),
                selectinload(StoreCheck.items).selectinload(StoreCheckItem.bom_item),
                selectinload(StoreCheck.sales_order).selectinload(SalesOrder.customer),
                selectinload(StoreCheck.bom_header),
            ).where(StoreCheck.sales_order_id == sales_order_id).order_by(StoreCheck.created_at.desc())
        )
        return result.scalars().first()

    async def list_store_checks(
        self,
        sales_order_id: Optional[str] = None,
        status: Optional[str] = None,
        page: int = 1,
        page_size: int = 50,
    ) -> tuple[list[StoreCheck], int]:
        offset = (page - 1) * page_size
        return await self.repo.list_store_checks(sales_order_id, status, offset, page_size)

    async def run_store_check(self, bom_id: str, user_id: str) -> StoreCheck:
        """Check availability for all BOM items."""
        bom = await self._get_bom_with_items(bom_id)

        # Check if store check already exists for this BOM
        existing_sc = await self.db.execute(
            select(StoreCheck).where(StoreCheck.bom_header_id == bom_id, StoreCheck.status != "COMPLETED")
        )
        existing = existing_sc.scalar_one_or_none()
        if existing:
            # Return existing one
            return await self._get_store_check(existing.id)

        store_check = StoreCheck(
            id=str(uuid4()),
            bom_header_id=bom.id,
            sales_order_id=bom.sales_order_id,
            status="IN_PROGRESS",
            checked_by=user_id,
            checked_at=datetime.now(timezone.utc),
            created_by=user_id,
        )
        self.db.add(store_check)

        for bom_item in bom.items:
            free_stock, reserved_qty, shortage, status = await self.inventory_service._compute_stock_for_material(
                bom_item.material_id, bom_item.required_quantity
            )

            # Update BOM item with latest stock
            bom_item.available_stock = free_stock
            bom_item.reserved_stock = reserved_qty
            bom_item.shortage = shortage
            bom_item.availability_status = status

            item = StoreCheckItem(
                id=str(uuid4()),
                store_check_id=store_check.id,
                bom_item_id=bom_item.id,
                material_id=bom_item.material_id,
                required_quantity=bom_item.required_quantity,
                available_stock=free_stock + reserved_qty,
                reserved_stock=reserved_qty,
                free_stock=free_stock,
                shortage_quantity=shortage,
                availability_status=status,
                created_by=user_id,
            )
            self.db.add(item)

        # Audit Log: Store Check Created
        audit = AuditLog(
            id=str(uuid4()),
            user_id=user_id,
            entity_type="STORE_CHECK",
            entity_id=store_check.id,
            action="CREATE",
            timestamp=datetime.now(timezone.utc),
            details=f"Store availability check initiated for BOM {bom.bom_number} (SO: {bom.sales_order_id})",
        )
        self.db.add(audit)

        await self.db.commit()
        return await self._get_store_check(store_check.id)

    async def update_store_check_item(
        self,
        store_check_id: str,
        item_id: str,
        remarks: Optional[str] = None,
        availability_status: Optional[str] = None,
        user_id: str = "system",
    ) -> StoreCheckItem:
        """Edit / Update a store check item."""
        res = await self.db.execute(
            select(StoreCheckItem).where(
                StoreCheckItem.id == item_id,
                StoreCheckItem.store_check_id == store_check_id,
            )
        )
        item = res.scalar_one_or_none()
        if not item:
            raise NotFoundError("Store check item not found")

        old_remarks = item.remarks
        now = datetime.now(timezone.utc)
        if remarks is not None:
            item.remarks = remarks
        if availability_status is not None:
            item.availability_status = availability_status

        item.updated_by = user_id
        item.updated_at = now

        # Audit Log: Store Check Item Updated
        audit = AuditLog(
            id=str(uuid4()),
            user_id=user_id,
            entity_type="STORE_CHECK_ITEM",
            entity_id=item.id,
            action="UPDATE",
            field_name="remarks" if remarks is not None else "availability_status",
            old_value=old_remarks,
            new_value=item.remarks,
            timestamp=now,
            details=f"Store check item {item.id} updated for check {store_check_id}",
        )
        self.db.add(audit)
        await self.db.commit()
        return item

    async def cancel_store_check(self, store_check_id: str, user_id: str) -> StoreCheck:
        """Delete / Cancel a store check."""
        store_check = await self._get_store_check(store_check_id)
        now = datetime.now(timezone.utc)
        store_check.is_deleted = True
        store_check.deleted_at = now
        store_check.deleted_by = user_id
        store_check.status = "CANCELLED"

        # Audit Log: Store Check Cancelled/Deleted
        audit = AuditLog(
            id=str(uuid4()),
            user_id=user_id,
            entity_type="STORE_CHECK",
            entity_id=store_check.id,
            action="DELETE",
            timestamp=now,
            details=f"Store check {store_check.id} cancelled/deleted by user {user_id}",
        )
        self.db.add(audit)
        await self.db.commit()
        return store_check

    async def reserve_available_items(self, store_check_id: str, user_id: str) -> StoreCheck:
        """Reserve stock for AVAILABLE and PARTIALLY_AVAILABLE items."""
        store_check = await self._get_store_check(store_check_id)

        for item in store_check.items:
            if item.availability_status in ("AVAILABLE", "PARTIALLY_AVAILABLE"):
                reserve_qty = item.required_quantity if item.availability_status == "AVAILABLE" else item.free_stock
                if reserve_qty > 0:
                    reservation = await self.inventory_service.create_reservation(
                        MaterialReservationCreate(
                            material_id=item.material_id,
                            sales_order_id=store_check.sales_order_id,
                            bom_item_id=item.bom_item_id,
                            reserved_quantity=reserve_qty,
                            remarks=f"Reserved via Store Check {store_check.id[:8]}"
                        ),
                        user_id=user_id
                    )
                    # Record RESERVE in ledger
                    await self._record_ledger_reserve(reservation, user_id)
                    item.reservation_id = reservation.id

        store_check.status = "COMPLETED"
        store_check.completed_by = user_id
        store_check.completed_at = datetime.now(timezone.utc)

        # Audit Log: Materials Reserved
        audit = AuditLog(
            id=str(uuid4()),
            user_id=user_id,
            entity_type="STORE_CHECK",
            entity_id=store_check.id,
            action="RESERVE",
            timestamp=datetime.now(timezone.utc),
            details=f"Reserved materials against Sales Order {store_check.sales_order_id}",
        )
        self.db.add(audit)

        await self.db.commit()
        return await self._get_store_check(store_check.id)

    async def _record_ledger_reserve(self, reservation: MaterialReservation, user_id: str):
        """Record RESERVE transaction in stock ledger."""
        now = datetime.now(timezone.utc)
        ledger = StockLedger(
            id=str(uuid4()),
            material_id=reservation.material_id,
            warehouse_id=reservation.warehouse_id,
            transaction_type="RESERVE",
            quantity=reservation.reserved_quantity,
            unit="NOS",
            transaction_date=now,
            reference_type="material_reservation",
            reference_id=reservation.id,
            remarks=reservation.remarks,
            created_by=user_id,
        )
        self.db.add(ledger)

    async def create_purchase_requirements(self, store_check_id: str, user_id: str) -> list[PurchaseRequirement]:
        """Create PR for NOT_AVAILABLE and PARTIALLY_AVAILABLE shortage quantities."""
        store_check = await self._get_store_check(store_check_id)

        shortage_items = [
            item for item in store_check.items
            if item.availability_status in ("NOT_AVAILABLE", "PARTIALLY_AVAILABLE") and item.shortage_quantity > 0
        ]
        if not shortage_items:
            return []

        year = datetime.now(timezone.utc).year
        count_res = await self.db.execute(select(func.count(PurchaseRequirement.id)))
        seq = (count_res.scalar_one() or 0) + 1
        pr_number = f"PR-{year}-{seq:04d}"

        # Fetch Sales Order for required_by_date
        so_result = await self.db.execute(select(SalesOrder).where(SalesOrder.id == store_check.sales_order_id))
        sales_order = so_result.scalar_one_or_none()
        req_by_date = sales_order.original_delivery_date if sales_order else None

        pr = PurchaseRequirement(
            id=str(uuid4()),
            pr_number=pr_number,
            sequence_number=seq,
            sales_order_id=store_check.sales_order_id,
            bom_header_id=store_check.bom_header_id,
            store_check_id=store_check.id,
            status="OPEN",
            required_by_date=req_by_date,
            remarks=f"Auto-generated from Store Check {store_check.id[:8]}",
            created_by=user_id,
        )
        self.db.add(pr)

        for item in shortage_items:
            pr_item = PurchaseRequirementItem(
                id=str(uuid4()),
                requirement_id=pr.id,
                material_id=item.material_id,
                required_quantity=item.shortage_quantity,
                available_quantity=item.available_stock,
                shortage_quantity=item.shortage_quantity,
                status="Purchase Required",
                required_by_date=req_by_date,
                unit=item.bom_item.unit if item.bom_item else "NOS",
                remarks=f"Shortage for SO {store_check.sales_order_id[:8]}",
            )
            self.db.add(pr_item)
            item.purchase_requirement_item_id = pr_item.id

        # Record initial status history
        history = PurchaseRequirementStatusHistory(
            id=str(uuid4()),
            requirement_id=pr.id,
            from_status=None,
            to_status="Purchase Required",
            changed_by=user_id,
            changed_at=datetime.now(timezone.utc),
            remarks=f"Auto-generated requirement for {len(shortage_items)} shortage items",
        )
        self.db.add(history)

        # Update Sales Order status
        if sales_order and sales_order.status in ("STORE_CHECK", "PENDING", "APPROVED"):
            sales_order.status = "PURCHASE_PENDING"

        # Audit Log: Purchase Requirement Auto-Created
        audit = AuditLog(
            id=str(uuid4()),
            user_id=user_id,
            entity_type="PURCHASE_REQUIREMENT",
            entity_id=pr.id,
            action="CREATE",
            timestamp=datetime.now(timezone.utc),
            details=f"Auto-generated PR {pr_number} for {len(shortage_items)} shortage items against SO {store_check.sales_order_id}",
        )
        self.db.add(audit)

        # Dispatch notifications: Material shortage identified & Purchase required
        so_num = sales_order.order_number if sales_order else (store_check.sales_order_id[:8] if store_check.sales_order_id else "SO")
        notif_shortage = Notification(
            id=str(uuid4()),
            user_id=user_id,
            type="WARNING",
            title="Material shortage identified",
            message=f"Material shortage identified for Sales Order {so_num}. Auto-generated PR {pr_number} with {len(shortage_items)} shortage items.",
            sales_order_id=store_check.sales_order_id,
            entity_type="PURCHASE_REQUIREMENT",
            action_url="/purchase",
            is_read=False,
        )
        self.db.add(notif_shortage)

        notif_purchase = Notification(
            id=str(uuid4()),
            user_id=user_id,
            type="INFO",
            title="Purchase required",
            message=f"Purchase required: Requirement {pr_number} ready for RFQ / Vendor sourcing.",
            sales_order_id=store_check.sales_order_id,
            entity_type="PURCHASE_REQUIREMENT",
            action_url="/purchase",
            is_read=False,
        )
        self.db.add(notif_purchase)

        await self.db.commit()
        pr_res = await self.db.execute(
            select(PurchaseRequirement)
            .options(
                selectinload(PurchaseRequirement.items).selectinload(PurchaseRequirementItem.material)
            )
            .where(PurchaseRequirement.id == pr.id)
        )
        return [pr_res.scalar_one()]

    async def check_all_materials_ready(self, sales_order_id: str) -> bool:
        """Check if all BOM items for SO are available (including received POs)."""
        # Get all BOM items for this sales order
        bom_result = await self.db.execute(
            select(BOMHeader).options(selectinload(BOMHeader.items)).where(BOMHeader.sales_order_id == sales_order_id)
        )
        bom = bom_result.scalar_one_or_none()
        if not bom:
            return False

        for item in bom.items:
            free_stock, reserved_qty, shortage, status = await self.inventory_service._compute_stock_for_material(
                item.material_id, item.required_quantity
            )
            if shortage > 0:
                return False
        return True

    async def complete_store_check(self, store_check_id: str, user_id: str) -> StoreCheck:
        """Complete store check - auto-create Planning task if all materials ready."""
        store_check = await self.reserve_available_items(store_check_id, user_id)
        await self.create_purchase_requirements(store_check_id, user_id)

        # Check if all materials ready -> auto-create Planning task
        if await self.check_all_materials_ready(store_check.sales_order_id):
            await self._create_planning_task(store_check.sales_order_id, user_id)
            # Update SO status
            so_result = await self.db.execute(select(SalesOrder).where(SalesOrder.id == store_check.sales_order_id))
            sales_order = so_result.scalar_one_or_none()
            if sales_order:
                sales_order.status = "MATERIAL_READY"
                await self.db.flush()

        # Audit Log: Store Check Completed
        audit = AuditLog(
            id=str(uuid4()),
            user_id=user_id,
            entity_type="STORE_CHECK",
            entity_id=store_check.id,
            action="COMPLETE",
            timestamp=datetime.now(timezone.utc),
            details=f"Completed store check for SO {store_check.sales_order_id}",
        )
        self.db.add(audit)
        await self.db.commit()

        return await self._get_store_check(store_check.id)


    async def _create_planning_task(self, sales_order_id: str, user_id: str):
        """Create Planning task when all materials are ready."""
        now = datetime.now(timezone.utc)

        # Get Planning department allowed days
        dept_res = await self.db.execute(
            select(Department).where(func.lower(Department.name) == "planning")
        )
        planning_dept = dept_res.scalar_one_or_none()
        allowed_days = planning_dept.allowed_days if planning_dept else DEFAULT_DEPARTMENT_ALLOWED_DAYS.get("Planning", 1)
        target_date = now + timedelta(days=allowed_days)

        # Check existing planning task
        planning_task_res = await self.db.execute(
            select(Task).where(
                Task.sales_order_id == sales_order_id,
                Task.task_type == TaskType.PLANNING,
                Task.status != TaskStatus.COMPLETED,
            )
        )
        existing_planning_task = planning_task_res.scalars().first()

        so_result = await self.db.execute(select(SalesOrder).where(SalesOrder.id == sales_order_id))
        sales_order = so_result.scalar_one_or_none()
        order_number = sales_order.order_number if sales_order else "N/A"

        if not existing_planning_task:
            new_planning_task = Task(
                id=str(uuid4()),
                sales_order_id=sales_order_id,
                department_id=planning_dept.id if planning_dept else None,
                task_type=TaskType.PLANNING,
                stage="Production Planning",
                status=TaskStatus.NOT_STARTED,
                priority=sales_order.priority if sales_order else "MEDIUM",
                title=f"Production Planning for {order_number}",
                allowed_days=allowed_days,
                target_date=target_date,
                created_by=user_id,
            )
            self.db.add(new_planning_task)

            # Notify Planning department
            notif = Notification(
                id=str(uuid4()),
                user_id=user_id,
                type="INFO",
                title=f"Materials Ready: {order_number}",
                message=f"All materials for order {order_number} are available. Production Planning task created (SLA: {allowed_days} day).",
                sales_order_id=sales_order_id,
                entity_type="PLANNING",
                action_url="/planning",
                is_read=False,
            )
            self.db.add(notif)

            # Update SO status
            if sales_order:
                sales_order.status = "IN_PLANNING"
