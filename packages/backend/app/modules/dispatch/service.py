"""
Dispatch Module — Service Layer
"""

from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.modules.dispatch.models import Dispatch, DispatchDocument
from app.modules.dispatch.repository import DispatchRepository
from app.modules.dispatch.schemas import (
    DispatchCreate,
    DispatchDeliveryRequest,
    DispatchDocumentCreate,
    DispatchPackingRequest,
    DispatchShippingRequest,
)
from app.modules.sales_orders.models import SalesOrder


class DispatchService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = DispatchRepository(db)

    async def create_dispatch(self, data: DispatchCreate, user_id: str) -> Dispatch:
        now = datetime.now(timezone.utc)
        seq_count = (await self.db.execute(select(func.count(Dispatch.id)))).scalar_one()
        dispatch_number = f"DSP-{now.year}-{seq_count + 1:04d}"

        dispatch = Dispatch(
            id=str(uuid4()),
            dispatch_number=dispatch_number,
            sales_order_id=data.sales_order_id,
            status="READY",
            remarks=data.remarks,
            created_by=user_id,
        )
        await self.repo.create_dispatch(dispatch)
        await self.db.commit()
        return dispatch

    async def get_dispatch(self, dispatch_id: str) -> Dispatch:
        dispatch = await self.repo.get_dispatch(dispatch_id)
        if not dispatch:
            raise NotFoundError("Dispatch record not found")
        return dispatch

    async def list_dispatches(self, sales_order_id: Optional[str] = None, status: Optional[str] = None, page: int = 1, page_size: int = 20):
        offset = (page - 1) * page_size
        return await self.repo.list_dispatches(sales_order_id, status, offset, page_size)

    async def record_packing(self, dispatch_id: str, data: DispatchPackingRequest, user_id: str) -> Dispatch:
        dispatch = await self.get_dispatch(dispatch_id)
        now = datetime.now(timezone.utc)
        dispatch.status = "PACKED"
        dispatch.packed_by = user_id
        dispatch.packed_at = now
        dispatch.total_packages = data.total_packages
        if data.remarks:
            dispatch.remarks = (dispatch.remarks or "") + f" | Packing: {data.remarks}"
        dispatch.updated_by = user_id
        await self.db.commit()
        return dispatch

    async def record_shipping(self, dispatch_id: str, data: DispatchShippingRequest, user_id: str) -> Dispatch:
        dispatch = await self.get_dispatch(dispatch_id)
        now = datetime.now(timezone.utc)
        dispatch.status = "DISPATCHED"
        dispatch.dispatched_by = user_id
        dispatch.dispatched_at = now
        dispatch.transport_mode = data.transport_mode
        dispatch.transporter_name = data.transporter_name
        dispatch.vehicle_number = data.vehicle_number
        dispatch.tracking_number = data.tracking_number
        if data.remarks:
            dispatch.remarks = (dispatch.remarks or "") + f" | Shipping: {data.remarks}"
        dispatch.updated_by = user_id

        # Update sales order status to DISPATCHED
        so = await self.db.get(SalesOrder, dispatch.sales_order_id)
        if so:
            so.status = "DISPATCHED"
            so.updated_by = user_id

        await self.db.commit()
        return dispatch

    async def record_delivery(self, dispatch_id: str, data: DispatchDeliveryRequest, user_id: str) -> Dispatch:
        dispatch = await self.get_dispatch(dispatch_id)
        now = datetime.now(timezone.utc)
        dispatch.status = "DELIVERED"
        dispatch.delivered_at = now
        dispatch.received_by = data.received_by
        dispatch.delivery_remarks = data.delivery_remarks
        dispatch.updated_by = user_id

        # Update sales order status to COMPLETED
        so = await self.db.get(SalesOrder, dispatch.sales_order_id)
        if so:
            so.status = "COMPLETED"
            so.completed_at = now
            so.updated_by = user_id

        await self.db.commit()
        return dispatch

    async def add_document(self, dispatch_id: str, data: DispatchDocumentCreate, user_id: str) -> DispatchDocument:
        dispatch = await self.get_dispatch(dispatch_id)
        doc = DispatchDocument(
            id=str(uuid4()),
            dispatch_id=dispatch.id,
            document_type=data.document_type,
            document_number=data.document_number,
            file_path=data.file_path,
            file_name=data.file_name,
            remarks=data.remarks,
            created_by=user_id,
        )
        await self.repo.add_document(doc)
        await self.db.commit()
        return doc
