"""
Inventory Module — Service Layer
"""

from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.modules.inventory.models import (
    MaterialIssue,
    MaterialReceipt,
    MaterialReservation,
    StockLedger,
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
