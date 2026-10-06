"""
Purchase Module — Pydantic Schemas
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field

from app.modules.masters.schemas import MaterialResponse, SupplierResponse


# --- PR ---
class PRItemCreate(BaseModel):
    material_id: str
    required_quantity: float = Field(..., gt=0)
    unit: Optional[str] = "NOS"
    remarks: Optional[str] = None


class PRItemResponse(PRItemCreate):
    id: str
    requirement_id: str
    material: Optional[MaterialResponse] = None

    class Config:
        from_attributes = True


class PRCreate(BaseModel):
    sales_order_id: str
    bom_header_id: Optional[str] = None
    remarks: Optional[str] = None
    items: list[PRItemCreate] = []


class PRResponse(BaseModel):
    id: str
    sales_order_id: str
    bom_header_id: Optional[str] = None
    status: str
    remarks: Optional[str] = None
    created_at: datetime
    items: list[PRItemResponse] = []

    class Config:
        from_attributes = True


# --- PO ---
class POItemCreate(BaseModel):
    material_id: str
    quantity: float = Field(..., gt=0)
    unit: Optional[str] = "NOS"
    unit_price: float = Field(..., ge=0)
    remarks: Optional[str] = None


class POItemResponse(BaseModel):
    id: str
    purchase_order_id: str
    material_id: str
    quantity: float
    unit: Optional[str] = None
    unit_price: Optional[float] = None
    total_price: Optional[float] = None
    received_quantity: float = 0.0
    remarks: Optional[str] = None
    material: Optional[MaterialResponse] = None

    class Config:
        from_attributes = True


class POCreate(BaseModel):
    supplier_id: str
    sales_order_id: Optional[str] = None
    requirement_id: Optional[str] = None
    expected_delivery_date: Optional[datetime] = None
    payment_terms: Optional[str] = None
    remarks: Optional[str] = None
    items: list[POItemCreate] = []


class POStatusHistoryResponse(BaseModel):
    id: str
    from_status: Optional[str] = None
    to_status: str
    changed_by: str
    changed_at: datetime
    remarks: Optional[str] = None

    class Config:
        from_attributes = True


class POResponse(BaseModel):
    id: str
    po_number: str
    supplier_id: str
    sales_order_id: Optional[str] = None
    requirement_id: Optional[str] = None
    status: str
    order_date: datetime
    expected_delivery_date: Optional[datetime] = None
    total_amount: Optional[float] = None
    currency: str = "INR"
    payment_terms: Optional[str] = None
    remarks: Optional[str] = None
    created_at: datetime
    supplier: Optional[SupplierResponse] = None

    class Config:
        from_attributes = True


class PODetailResponse(POResponse):
    items: list[POItemResponse] = []
    status_history: list[POStatusHistoryResponse] = []


class POStatusUpdateRequest(BaseModel):
    to_status: str
    remarks: Optional[str] = None


# --- Quotation ---
class SupplierQuotationCreate(BaseModel):
    supplier_id: str
    material_id: str
    requirement_id: Optional[str] = None
    quantity: float = Field(..., gt=0)
    unit_price: float = Field(..., gt=0)
    delivery_days: Optional[int] = None
    validity_days: Optional[int] = None
    remarks: Optional[str] = None


class SupplierQuotationResponse(SupplierQuotationCreate):
    id: str
    total_price: float
    status: str
    created_at: datetime
    supplier: Optional[SupplierResponse] = None

    class Config:
        from_attributes = True
