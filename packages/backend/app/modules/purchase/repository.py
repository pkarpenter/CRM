"""
Purchase Module — Repository Layer
"""

from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import func, select, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload, selectinload, raiseload

from app.modules.customers.models import Customer
from app.modules.masters.models import Material, Supplier
from app.modules.purchase.models import (
    PurchaseOrder,
    PurchaseOrderItem,
    PurchaseOrderStatusHistory,
    PurchaseRequirement,
    PurchaseRequirementItem,
    PurchaseRequirementStatusHistory,
    SupplierQuotation,
)
from app.modules.sales_orders.models import SalesOrder


class PurchaseRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_next_po_sequence(self, year: int) -> int:
        result = await self.db.execute(
            select(func.coalesce(func.max(PurchaseOrder.sequence_number), 0))
            .where(func.extract("year", PurchaseOrder.created_at) == year)
        )
        return (result.scalar_one() or 0) + 1

    async def get_next_pr_sequence(self, year: int) -> int:
        result = await self.db.execute(
            select(func.coalesce(func.max(PurchaseRequirement.sequence_number), 0))
            .where(func.extract("year", PurchaseRequirement.created_at) == year)
        )
        return (result.scalar_one() or 0) + 1

    # PR Header & Items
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
                selectinload(PurchaseRequirement.items).selectinload(PurchaseRequirementItem.material),
                selectinload(PurchaseRequirement.items).selectinload(PurchaseRequirementItem.supplier),
                selectinload(PurchaseRequirement.items).selectinload(PurchaseRequirementItem.purchase_order),
                selectinload(PurchaseRequirement.sales_order),
                selectinload(PurchaseRequirement.status_history),
            )
            .where(PurchaseRequirement.id == req_id, PurchaseRequirement.is_deleted.is_(False))
        )
        return result.scalar_one_or_none()

    async def get_requirement_item(self, item_id: str) -> Optional[PurchaseRequirementItem]:
        result = await self.db.execute(
            select(PurchaseRequirementItem)
            .options(
                joinedload(PurchaseRequirementItem.material),
                joinedload(PurchaseRequirementItem.supplier),
                joinedload(PurchaseRequirementItem.purchase_order),
                joinedload(PurchaseRequirementItem.requirement).joinedload(PurchaseRequirement.sales_order),
            )
            .where(PurchaseRequirementItem.id == item_id)
        )
        return result.scalars().first()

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
                selectinload(PurchaseRequirement.items).selectinload(PurchaseRequirementItem.material),
                selectinload(PurchaseRequirement.items).selectinload(PurchaseRequirementItem.supplier),
                selectinload(PurchaseRequirement.items).selectinload(PurchaseRequirementItem.purchase_order),
                selectinload(PurchaseRequirement.sales_order),
            )
            .order_by(PurchaseRequirement.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(result.scalars().all()), total

    async def delete_requirement(self, req: PurchaseRequirement, user_id: str) -> None:
        req.is_deleted = True
        req.deleted_at = datetime.now(timezone.utc)
        req.deleted_by = user_id
        await self.db.flush()

    async def delete_requirement_item(self, item: PurchaseRequirementItem) -> None:
        await self.db.delete(item)
        await self.db.flush()

    # Shortage items query (16 dashboard fields)
    async def list_shortages(
        self,
        sales_order_id: Optional[str] = None,
        supplier_id: Optional[str] = None,
        status: Optional[str] = None,
        search: Optional[str] = None,
        offset: int = 0,
        limit: int = 50,
    ) -> tuple[list[PurchaseRequirementItem], int]:
        base_query = (
            select(PurchaseRequirementItem)
            .join(PurchaseRequirement, PurchaseRequirementItem.requirement_id == PurchaseRequirement.id)
            .where(PurchaseRequirement.is_deleted.is_(False))
        )

        if sales_order_id:
            base_query = base_query.where(PurchaseRequirement.sales_order_id == sales_order_id)
        if supplier_id:
            base_query = base_query.where(PurchaseRequirementItem.supplier_id == supplier_id)
        if status:
            base_query = base_query.where(PurchaseRequirementItem.status == status)

        if search:
            search_pattern = f"%{search}%"
            base_query = base_query.join(Material, PurchaseRequirementItem.material_id == Material.id).where(
                or_(
                    Material.name.ilike(search_pattern),
                    Material.code.ilike(search_pattern),
                    Material.grade.ilike(search_pattern),
                    PurchaseRequirement.pr_number.ilike(search_pattern),
                    PurchaseRequirementItem.po_number.ilike(search_pattern),
                )
            )

        query = (
            base_query.options(
                joinedload(PurchaseRequirementItem.material).options(
                    joinedload(Material.category),
                    joinedload(Material.unit),
                ),
                joinedload(PurchaseRequirementItem.supplier),
                joinedload(PurchaseRequirementItem.purchase_order).options(
                    raiseload(PurchaseOrder.status_history),
                    raiseload(PurchaseOrder.items),
                    raiseload(PurchaseOrder.supplier),
                    raiseload(PurchaseOrder.requirement),
                    raiseload(PurchaseOrder.sales_order),
                ),
                joinedload(PurchaseRequirementItem.requirement).options(
                    raiseload(PurchaseRequirement.items),
                    raiseload(PurchaseRequirement.status_history),
                    joinedload(PurchaseRequirement.sales_order).options(
                        raiseload(SalesOrder.items),
                        joinedload(SalesOrder.customer),
                    ),
                ),
            )
            .order_by(PurchaseRequirementItem.created_at.desc())
            .offset(offset)
            .limit(limit)
        )

        result = await self.db.execute(query)
        items = list(result.scalars().unique().all())

        if offset == 0 and len(items) < limit:
            total = len(items)
        else:
            count_q = select(func.count(PurchaseRequirementItem.id)).select_from(base_query.subquery())
            total = (await self.db.execute(count_q)).scalar_one()

        return items, total

    # Status History
    async def add_pr_status_history(self, history: PurchaseRequirementStatusHistory) -> PurchaseRequirementStatusHistory:
        self.db.add(history)
        return history

    async def list_pr_status_history(
        self, requirement_id: Optional[str] = None, item_id: Optional[str] = None
    ) -> list[PurchaseRequirementStatusHistory]:
        query = select(PurchaseRequirementStatusHistory).options(selectinload(PurchaseRequirementStatusHistory.user))
        if requirement_id:
            query = query.where(PurchaseRequirementStatusHistory.requirement_id == requirement_id)
        if item_id:
            query = query.where(PurchaseRequirementStatusHistory.item_id == item_id)
        result = await self.db.execute(query.order_by(PurchaseRequirementStatusHistory.changed_at.desc()))
        return list(result.scalars().all())

    # PO Operations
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
                selectinload(PurchaseOrder.sales_order),
                selectinload(PurchaseOrder.status_history).selectinload(PurchaseOrderStatusHistory.user),
            )
            .where(PurchaseOrder.id == po_id, PurchaseOrder.is_deleted.is_(False))
        )
        return result.scalar_one_or_none()

    async def list_orders(
        self,
        supplier_id: Optional[str] = None,
        status: Optional[str] = None,
        sales_order_id: Optional[str] = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[PurchaseOrder], int]:
        base_query = select(PurchaseOrder).where(PurchaseOrder.is_deleted.is_(False))
        if supplier_id:
            base_query = base_query.where(PurchaseOrder.supplier_id == supplier_id)
        if status:
            base_query = base_query.where(PurchaseOrder.status == status)
        if sales_order_id:
            base_query = base_query.where(PurchaseOrder.sales_order_id == sales_order_id)

        query = (
            base_query.options(
                joinedload(PurchaseOrder.supplier),
                joinedload(PurchaseOrder.sales_order).options(
                    raiseload(SalesOrder.items),
                    raiseload(SalesOrder.customer),
                ),
                joinedload(PurchaseOrder.requirement).options(
                    raiseload(PurchaseRequirement.items),
                    raiseload(PurchaseRequirement.status_history),
                ),
                joinedload(PurchaseOrder.items).joinedload(PurchaseOrderItem.material).options(
                    joinedload(Material.category),
                    joinedload(Material.unit),
                ),
                raiseload(PurchaseOrder.status_history),
            )
            .order_by(PurchaseOrder.created_at.desc())
            .offset(offset)
            .limit(limit)
        )

        result = await self.db.execute(query)
        items = list(result.scalars().unique().all())

        if offset == 0 and len(items) < limit:
            total = len(items)
        else:
            count_q = select(func.count(PurchaseOrder.id)).where(PurchaseOrder.is_deleted.is_(False))
            if supplier_id:
                count_q = count_q.where(PurchaseOrder.supplier_id == supplier_id)
            if status:
                count_q = count_q.where(PurchaseOrder.status == status)
            if sales_order_id:
                count_q = count_q.where(PurchaseOrder.sales_order_id == sales_order_id)
            total = (await self.db.execute(count_q)).scalar_one()

        return items, total

    async def delete_order(self, po: PurchaseOrder, user_id: str) -> None:
        po.is_deleted = True
        po.deleted_at = datetime.now(timezone.utc)
        po.deleted_by = user_id
        await self.db.flush()

    # Quotations
    async def create_quotation(self, quot: SupplierQuotation) -> SupplierQuotation:
        self.db.add(quot)
        await self.db.flush()
        return quot

    async def get_quotation(self, quote_id: str) -> Optional[SupplierQuotation]:
        result = await self.db.execute(
            select(SupplierQuotation)
            .options(
                selectinload(SupplierQuotation.supplier),
                selectinload(SupplierQuotation.material),
            )
            .where(SupplierQuotation.id == quote_id)
        )
        return result.scalar_one_or_none()

    async def list_quotations(self, requirement_id: Optional[str] = None) -> list[SupplierQuotation]:
        query = select(SupplierQuotation).options(
            selectinload(SupplierQuotation.supplier),
            selectinload(SupplierQuotation.material),
        )
        if requirement_id:
            query = query.where(SupplierQuotation.requirement_id == requirement_id)
        result = await self.db.execute(query.order_by(SupplierQuotation.created_at.desc()))
        return list(result.scalars().all())

    async def delete_quotation(self, quot: SupplierQuotation) -> None:
        await self.db.delete(quot)
        await self.db.flush()
