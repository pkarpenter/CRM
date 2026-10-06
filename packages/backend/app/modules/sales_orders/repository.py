"""
Sales Orders Module — Repository Layer
"""

from datetime import datetime
from typing import Optional
from sqlalchemy import func, select, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.sales_orders.models import SalesOrder, SalesOrderItem


class SalesOrderRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_next_sequence(self, year: int) -> int:
        result = await self.db.execute(
            select(func.coalesce(func.max(SalesOrder.sequence_number), 0))
            .where(func.extract("year", SalesOrder.created_at) == year)
        )
        current = result.scalar_one()
        return current + 1

    async def get_by_id(self, order_id: str, load_items: bool = True) -> Optional[SalesOrder]:
        query = select(SalesOrder).where(SalesOrder.id == order_id, SalesOrder.is_deleted.is_(False))
        if load_items:
            query = query.options(selectinload(SalesOrder.items), selectinload(SalesOrder.customer))
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    async def get_by_order_number(self, order_number: str) -> Optional[SalesOrder]:
        result = await self.db.execute(
            select(SalesOrder)
            .options(selectinload(SalesOrder.items), selectinload(SalesOrder.customer))
            .where(SalesOrder.order_number == order_number, SalesOrder.is_deleted.is_(False))
        )
        return result.scalar_one_or_none()

    async def list_orders(
        self,
        offset: int = 0,
        limit: int = 20,
        customer_id: Optional[str] = None,
        status: Optional[str] = None,
        priority: Optional[str] = None,
        search: Optional[str] = None,
        date_from: Optional[datetime] = None,
        date_to: Optional[datetime] = None,
    ) -> tuple[list[SalesOrder], int]:
        query = (
            select(SalesOrder)
            .options(selectinload(SalesOrder.customer))
            .where(SalesOrder.is_deleted.is_(False))
        )

        if customer_id:
            query = query.where(SalesOrder.customer_id == customer_id)
        if status:
            query = query.where(SalesOrder.status == status)
        if priority:
            query = query.where(SalesOrder.priority == priority)
        if date_from:
            query = query.where(SalesOrder.original_delivery_date >= date_from)
        if date_to:
            query = query.where(SalesOrder.original_delivery_date <= date_to)
        if search:
            pat = f"%{search.lower()}%"
            query = query.where(
                or_(
                    func.lower(SalesOrder.order_number).like(pat),
                    func.lower(SalesOrder.title).like(pat),
                    func.lower(SalesOrder.customer_po_number).like(pat),
                )
            )

        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        query = query.order_by(SalesOrder.created_at.desc()).offset(offset).limit(limit)
        result = await self.db.execute(query)
        return list(result.scalars().all()), total

    async def create(self, order: SalesOrder) -> SalesOrder:
        self.db.add(order)
        await self.db.flush()
        return order

    async def add_item(self, item: SalesOrderItem) -> SalesOrderItem:
        self.db.add(item)
        await self.db.flush()
        return item
