"""
Inventory Module — Repository Layer
"""

from typing import Optional
from sqlalchemy import func, select, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.inventory.models import (
    MaterialIssue,
    MaterialReceipt,
    MaterialReservation,
    StockLedger,
    StoreCheck,
    StoreCheckItem,
)
from app.modules.masters.models import Material, MaterialCategory, Unit
from app.modules.sales_orders.models import SalesOrder


class InventoryRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def add_ledger_entry(self, entry: StockLedger) -> StockLedger:
        self.db.add(entry)
        await self.db.flush()
        return entry

    async def list_ledger(
        self,
        material_id: Optional[str] = None,
        warehouse_id: Optional[str] = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[StockLedger], int]:
        query = select(StockLedger)
        if material_id:
            query = query.where(StockLedger.material_id == material_id)
        if warehouse_id:
            query = query.where(StockLedger.warehouse_id == warehouse_id)

        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        result = await self.db.execute(
            query.order_by(StockLedger.transaction_date.desc()).offset(offset).limit(limit)
        )
        return list(result.scalars().all()), total

    async def create_reservation(self, res: MaterialReservation) -> MaterialReservation:
        self.db.add(res)
        await self.db.flush()
        return res

    async def list_reservations(
        self,
        sales_order_id: Optional[str] = None,
        material_id: Optional[str] = None,
        status: Optional[str] = None,
        offset: int = 0,
        limit: int = 50,
    ) -> tuple[list[MaterialReservation], int]:
        query = select(MaterialReservation).options(
            selectinload(MaterialReservation.sales_order).selectinload(SalesOrder.customer),
            selectinload(MaterialReservation.material),
        )
        if sales_order_id:
            query = query.where(MaterialReservation.sales_order_id == sales_order_id)
        if material_id:
            query = query.where(MaterialReservation.material_id == material_id)
        if status:
            query = query.where(MaterialReservation.status == status)

        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        result = await self.db.execute(
            query.order_by(MaterialReservation.created_at.desc()).offset(offset).limit(limit)
        )
        return list(result.scalars().all()), total

    async def get_reservation(self, res_id: str) -> Optional[MaterialReservation]:
        result = await self.db.execute(
            select(MaterialReservation).options(
                selectinload(MaterialReservation.sales_order).selectinload(SalesOrder.customer),
                selectinload(MaterialReservation.material),
            ).where(MaterialReservation.id == res_id)
        )
        return result.scalar_one_or_none()

    async def create_receipt(self, receipt: MaterialReceipt) -> MaterialReceipt:
        self.db.add(receipt)
        await self.db.flush()
        return receipt

    async def list_receipts(
        self,
        material_id: Optional[str] = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[MaterialReceipt], int]:
        query = select(MaterialReceipt)
        if material_id:
            query = query.where(MaterialReceipt.material_id == material_id)
        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()
        result = await self.db.execute(query.order_by(MaterialReceipt.received_date.desc()).offset(offset).limit(limit))
        return list(result.scalars().all()), total

    async def create_issue(self, issue: MaterialIssue) -> MaterialIssue:
        self.db.add(issue)
        await self.db.flush()
        return issue

    async def list_issues(
        self,
        sales_order_id: Optional[str] = None,
        material_id: Optional[str] = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[MaterialIssue], int]:
        query = select(MaterialIssue).options(
            selectinload(MaterialIssue.sales_order).selectinload(SalesOrder.customer),
            selectinload(MaterialIssue.material),
        )
        if sales_order_id:
            query = query.where(MaterialIssue.sales_order_id == sales_order_id)
        if material_id:
            query = query.where(MaterialIssue.material_id == material_id)
        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()
        result = await self.db.execute(query.order_by(MaterialIssue.issued_date.desc()).offset(offset).limit(limit))
        return list(result.scalars().all()), total

    async def list_store_checks(
        self,
        sales_order_id: Optional[str] = None,
        status: Optional[str] = None,
        offset: int = 0,
        limit: int = 50,
    ) -> tuple[list[StoreCheck], int]:
        query = select(StoreCheck).options(
            selectinload(StoreCheck.items).selectinload(StoreCheckItem.material),
            selectinload(StoreCheck.items).selectinload(StoreCheckItem.bom_item),
            selectinload(StoreCheck.sales_order).selectinload(SalesOrder.customer),
            selectinload(StoreCheck.bom_header),
        ).where(StoreCheck.is_deleted.is_(False))
        if sales_order_id:
            query = query.where(StoreCheck.sales_order_id == sales_order_id)
        if status:
            query = query.where(StoreCheck.status == status)

        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()
        result = await self.db.execute(
            query.order_by(StoreCheck.created_at.desc()).offset(offset).limit(limit)
        )
        return list(result.scalars().all()), total
