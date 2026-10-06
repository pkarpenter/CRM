"""
Purchase Module — Repository Layer
"""

from typing import Optional
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.purchase.models import (
    PurchaseOrder,
    PurchaseOrderItem,
    PurchaseOrderStatusHistory,
    PurchaseRequirement,
    PurchaseRequirementItem,
    SupplierQuotation,
)


class PurchaseRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_next_po_sequence(self, year: int) -> int:
        result = await self.db.execute(
            select(func.coalesce(func.max(PurchaseOrder.sequence_number), 0))
            .where(func.extract("year", PurchaseOrder.created_at) == year)
        )
        return result.scalar_one() + 1

    # PR
    async def create_requirement(self, req: PurchaseRequirement) -> PurchaseRequirement:
        self.db.add(req)
        await self.db.flush()
        return req

    async def add_requirement_item(self, item: PurchaseRequirementItem) -> PurchaseRequirementItem:
        self.db.add(item)
        await self.db.flush()
        return item

    async def get_requirement(self, req_id: str) -> Optional[PurchaseRequirement]:
        result = await self.db.execute(
            select(PurchaseRequirement)
            .options(
                selectinload(PurchaseRequirement.items).selectinload(PurchaseRequirementItem.material)
            )
            .where(PurchaseRequirement.id == req_id, PurchaseRequirement.is_deleted.is_(False))
        )
        return result.scalar_one_or_none()

    async def list_requirements(
        self,
        sales_order_id: Optional[str] = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[PurchaseRequirement], int]:
        query = select(PurchaseRequirement).where(PurchaseRequirement.is_deleted.is_(False))
        if sales_order_id:
            query = query.where(PurchaseRequirement.sales_order_id == sales_order_id)
        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        result = await self.db.execute(
            query.options(
                selectinload(PurchaseRequirement.items).selectinload(PurchaseRequirementItem.material)
            )
            .order_by(PurchaseRequirement.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(result.scalars().all()), total

    # PO
    async def create_order(self, po: PurchaseOrder) -> PurchaseOrder:
        self.db.add(po)
        await self.db.flush()
        return po

    async def add_order_item(self, item: PurchaseOrderItem) -> PurchaseOrderItem:
        self.db.add(item)
        await self.db.flush()
        return item

    async def add_status_history(self, history: PurchaseOrderStatusHistory) -> PurchaseOrderStatusHistory:
        self.db.add(history)
        await self.db.flush()
        return history

    async def get_order(self, po_id: str) -> Optional[PurchaseOrder]:
        result = await self.db.execute(
            select(PurchaseOrder)
            .options(
                selectinload(PurchaseOrder.items).selectinload(PurchaseOrderItem.material),
                selectinload(PurchaseOrder.supplier),
                selectinload(PurchaseOrder.status_history),
            )
            .where(PurchaseOrder.id == po_id, PurchaseOrder.is_deleted.is_(False))
        )
        return result.scalar_one_or_none()

    async def list_orders(
        self,
        supplier_id: Optional[str] = None,
        status: Optional[str] = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[PurchaseOrder], int]:
        query = select(PurchaseOrder).where(PurchaseOrder.is_deleted.is_(False))
        if supplier_id:
            query = query.where(PurchaseOrder.supplier_id == supplier_id)
        if status:
            query = query.where(PurchaseOrder.status == status)

        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        result = await self.db.execute(
            query.options(selectinload(PurchaseOrder.supplier))
            .order_by(PurchaseOrder.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(result.scalars().all()), total

    # Quotation
    async def create_quotation(self, quot: SupplierQuotation) -> SupplierQuotation:
        self.db.add(quot)
        await self.db.flush()
        return quot

    async def list_quotations(self, requirement_id: Optional[str] = None) -> list[SupplierQuotation]:
        query = select(SupplierQuotation).options(selectinload(SupplierQuotation.supplier))
        if requirement_id:
            query = query.where(SupplierQuotation.requirement_id == requirement_id)
        result = await self.db.execute(query.order_by(SupplierQuotation.created_at.desc()))
        return list(result.scalars().all())
