"""
Sales Orders Module — Repository Layer
"""

from datetime import datetime
from typing import Optional
from sqlalchemy import func, select, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload, joinedload, raiseload

from app.modules.sales_orders.models import SalesOrder, SalesOrderItem


class SalesOrderRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_next_sequence(self, year: int) -> int:
        result = await self.db.execute(
            select(func.coalesce(func.max(SalesOrder.sequence_number), 0))
            .where(func.extract("year", SalesOrder.created_at) == year)
        )
        current = result.scalar_one() or 0

        # Also inspect existing order_number pattern SO-{year}-% to guarantee order-wise sequence
        pattern = f"SO-{year}-%"
        ord_res = await self.db.execute(
            select(SalesOrder.order_number).where(SalesOrder.order_number.like(pattern))
        )
        for (ord_no,) in ord_res.all():
            if not ord_no:
                continue
            parts = ord_no.split("-")
            if len(parts) >= 3 and parts[-1].isdigit():
                num = int(parts[-1])
                if num > current and num < 9000:
                    current = num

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
        base_filters = [SalesOrder.is_deleted.is_(False)]

        if customer_id:
            base_filters.append(SalesOrder.customer_id == customer_id)
        if status:
            base_filters.append(SalesOrder.status == status)
        if priority:
            base_filters.append(SalesOrder.priority == priority)
        if date_from:
            base_filters.append(SalesOrder.original_delivery_date >= date_from)
        if date_to:
            base_filters.append(SalesOrder.original_delivery_date <= date_to)
        if search:
            pat = f"%{search.lower()}%"
            base_filters.append(
                or_(
                    func.lower(SalesOrder.order_number).like(pat),
                    func.lower(SalesOrder.title).like(pat),
                    func.lower(SalesOrder.customer_po_number).like(pat),
                )
            )

        # Single query with joinedload customer
        query = (
            select(SalesOrder)
            .options(joinedload(SalesOrder.customer), raiseload(SalesOrder.items))
            .where(*base_filters)
            .order_by(SalesOrder.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        result = await self.db.execute(query)
        items = list(result.scalars().unique().all())

        # If on page 1 and returned count is less than page limit, no need for a second DB roundtrip
        if offset == 0 and len(items) < limit:
            total = len(items)
        else:
            count_query = select(func.count(SalesOrder.id)).where(*base_filters)
            total = (await self.db.execute(count_query)).scalar_one()

        return items, total

    async def create(self, order: SalesOrder) -> SalesOrder:
        self.db.add(order)
        await self.db.flush()
        return order

    async def add_item(self, item: SalesOrderItem) -> SalesOrderItem:
        self.db.add(item)
        await self.db.flush()
        return item
