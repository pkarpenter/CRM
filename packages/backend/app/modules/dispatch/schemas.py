"""
Dispatch Module — Pydantic Schemas
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class DispatchDocumentCreate(BaseModel):
    document_type: str = Field(..., pattern="^(invoice|e_way_bill|lr|packing_list|challan)$")
    document_number: Optional[str] = None
    file_path: Optional[str] = None
    file_name: Optional[str] = None
    remarks: Optional[str] = None


class DispatchDocumentResponse(DispatchDocumentCreate):
    id: str
    dispatch_id: str
    created_at: datetime

    class Config:
        from_attributes = True


class DispatchCreate(BaseModel):
    sales_order_id: str
    remarks: Optional[str] = None


class DispatchPackingRequest(BaseModel):
    total_packages: int = Field(..., ge=1)
    remarks: Optional[str] = None


class DispatchShippingRequest(BaseModel):
    transport_mode: str = "ROAD"
    transporter_name: str = Field(..., min_length=2)
    vehicle_number: Optional[str] = None
    tracking_number: Optional[str] = None
    remarks: Optional[str] = None


class DispatchDeliveryRequest(BaseModel):
    received_by: str = Field(..., min_length=2)
    delivery_remarks: Optional[str] = None


class DispatchResponse(BaseModel):
    id: str
    dispatch_number: str
    sales_order_id: str
    status: str
    packed_by: Optional[str] = None
    packed_at: Optional[datetime] = None
    total_packages: Optional[int] = None
    dispatched_by: Optional[str] = None
    dispatched_at: Optional[datetime] = None
    transport_mode: Optional[str] = None
    transporter_name: Optional[str] = None
    vehicle_number: Optional[str] = None
    tracking_number: Optional[str] = None
    delivered_at: Optional[datetime] = None
    received_by: Optional[str] = None
    delivery_remarks: Optional[str] = None
    remarks: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class DispatchDetailResponse(DispatchResponse):
    documents: list[DispatchDocumentResponse] = []
