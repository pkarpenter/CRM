"""
Purchase Module — Service Layer
"""

from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError, ValidationError
from app.modules.purchase.models import (
    PurchaseOrder,
    PurchaseOrderItem,
    PurchaseOrderStatusHistory,
    PurchaseRequirement,
    PurchaseRequirementItem,
    SupplierQuotation,
)
from app.modules.purchase.repository import PurchaseRepository
from app.modules.purchase.schemas import (
    POCreate,
    POStatusUpdateRequest,
    PRCreate,
    SupplierQuotationCreate,
)


class PurchaseService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = PurchaseRepository(db)

    # PR
    async def create_requirement(self, data: PRCreate, user_id: str) -> PurchaseRequirement:
        req = PurchaseRequirement(
            id=str(uuid4()),
            sales_order_id=data.sales_order_id,
            bom_header_id=data.bom_header_id,
            status="OPEN",
            remarks=data.remarks,
            created_by=user_id,
        )
        await self.repo.create_requirement(req)

        for it in data.items:
            item = PurchaseRequirementItem(
                id=str(uuid4()),
                requirement_id=req.id,
                material_id=it.material_id,
                required_quantity=it.required_quantity,
                unit=it.unit,
                remarks=it.remarks,
            )
            await self.repo.add_requirement_item(item)

        await self.db.commit()
        return await self.repo.get_requirement(req.id)

    async def get_requirement(self, req_id: str) -> PurchaseRequirement:
        req = await self.repo.get_requirement(req_id)
        if not req:
            raise NotFoundError("Purchase requirement not found")
        return req

    async def list_requirements(self, sales_order_id: Optional[str] = None, page: int = 1, page_size: int = 20):
        offset = (page - 1) * page_size
        return await self.repo.list_requirements(sales_order_id, offset, page_size)

    # PO
    async def create_order(self, data: POCreate, user_id: str) -> PurchaseOrder:
        now = datetime.now(timezone.utc)
        year = now.year
        seq = await self.repo.get_next_po_sequence(year)
        po_number = f"PO-{year}-{seq:04d}"

        total_amount = sum(it.quantity * it.unit_price for it in data.items)

        po = PurchaseOrder(
            id=str(uuid4()),
            po_number=po_number,
            sequence_number=seq,
            supplier_id=data.supplier_id,
            requirement_id=data.requirement_id,
            sales_order_id=data.sales_order_id,
            status="PO_PENDING",
            order_date=now,
            expected_delivery_date=data.expected_delivery_date,
            total_amount=total_amount,
            payment_terms=data.payment_terms,
            remarks=data.remarks,
            created_by=user_id,
        )
        await self.repo.create_order(po)

        for it in data.items:
            po_item = PurchaseOrderItem(
                id=str(uuid4()),
                purchase_order_id=po.id,
                material_id=it.material_id,
                quantity=it.quantity,
                unit=it.unit,
                unit_price=it.unit_price,
                total_price=it.quantity * it.unit_price,
                received_quantity=0.0,
                remarks=it.remarks,
            )
            await self.repo.add_order_item(po_item)

        # Record initial status
        history = PurchaseOrderStatusHistory(
            id=str(uuid4()),
            purchase_order_id=po.id,
            from_status=None,
            to_status="PO_PENDING",
            changed_by=user_id,
            changed_at=now,
            remarks="PO generated",
        )
        await self.repo.add_status_history(history)

        await self.db.commit()
        return await self.repo.get_order(po.id)

    async def get_order(self, po_id: str) -> PurchaseOrder:
        po = await self.repo.get_order(po_id)
        if not po:
            raise NotFoundError("Purchase order not found")
        return po

    async def list_orders(self, supplier_id: Optional[str] = None, status: Optional[str] = None, page: int = 1, page_size: int = 20):
        offset = (page - 1) * page_size
        return await self.repo.list_orders(supplier_id, status, offset, page_size)

    async def update_order_status(self, po_id: str, data: POStatusUpdateRequest, user_id: str) -> PurchaseOrder:
        po = await self.get_order(po_id)
        now = datetime.now(timezone.utc)

        history = PurchaseOrderStatusHistory(
            id=str(uuid4()),
            purchase_order_id=po.id,
            from_status=po.status,
            to_status=data.to_status,
            changed_by=user_id,
            changed_at=now,
            remarks=data.remarks,
        )
        await self.repo.add_status_history(history)

        po.status = data.to_status
        po.updated_by = user_id
        await self.db.commit()
        return await self.get_order(po.id)

    # Quotations
    async def create_quotation(self, data: SupplierQuotationCreate, user_id: str) -> SupplierQuotation:
        quot = SupplierQuotation(
            id=str(uuid4()),
            requirement_id=data.requirement_id,
            supplier_id=data.supplier_id,
            material_id=data.material_id,
            quantity=data.quantity,
            unit_price=data.unit_price,
            total_price=data.quantity * data.unit_price,
            delivery_days=data.delivery_days,
            validity_days=data.validity_days,
            status="RECEIVED",
            remarks=data.remarks,
            created_by=user_id,
        )
        await self.repo.create_quotation(quot)
        await self.db.commit()
        return quot

    async def list_quotations(self, requirement_id: Optional[str] = None) -> list[SupplierQuotation]:
        return await self.repo.list_quotations(requirement_id)
