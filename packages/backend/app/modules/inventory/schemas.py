"""
Inventory Module — Pydantic Schemas
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field

from app.modules.masters.schemas import MaterialResponse


class StockSummaryResponse(BaseModel):
    material_id: str
    material_code: str
    material_name: str
    category_name: Optional[str] = None
    unit_symbol: Optional[str] = None
    total_received: float = 0.0
    total_issued: float = 0.0
    on_hand_stock: float = 0.0
    reserved_stock: float = 0.0
    free_stock: float = 0.0
    minimum_stock: float = 0.0
    reorder_level: float = 0.0
    is_low_stock: bool = False


class StockLedgerCreate(BaseModel):
    material_id: str
    warehouse_id: Optional[str] = None
    location_id: Optional[str] = None
    transaction_type: str = Field(..., pattern="^(INWARD|ISSUE|RESERVE|UNRESERVE|ADJUSTMENT)$")
    quantity: float = Field(..., gt=0)
    unit: Optional[str] = "NOS"
    reference_type: Optional[str] = None
    reference_id: Optional[str] = None
    batch_number: Optional[str] = None
    remarks: Optional[str] = None


class StockLedgerResponse(BaseModel):
    id: str
    material_id: str
    warehouse_id: Optional[str] = None
    location_id: Optional[str] = None
    transaction_type: str
    quantity: float
    unit: Optional[str] = None
    transaction_date: datetime
    reference_type: Optional[str] = None
    reference_id: Optional[str] = None
    batch_number: Optional[str] = None
    remarks: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class MaterialReservationCreate(BaseModel):
    material_id: str
    sales_order_id: str
    bom_item_id: Optional[str] = None
    warehouse_id: Optional[str] = None
    reserved_quantity: float = Field(..., gt=0)
    remarks: Optional[str] = None


class MaterialReservationResponse(BaseModel):
    id: str
    material_id: str
    sales_order_id: str
    bom_item_id: Optional[str] = None
    warehouse_id: Optional[str] = None
    reserved_quantity: float
    issued_quantity: float
    status: str
    remarks: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class MaterialReceiptCreate(BaseModel):
    purchase_order_id: Optional[str] = None
    supplier_id: Optional[str] = None
    material_id: str
    warehouse_id: Optional[str] = None
    quantity: float = Field(..., gt=0)
    unit: Optional[str] = "NOS"
    batch_number: Optional[str] = None
    invoice_number: Optional[str] = None
    remarks: Optional[str] = None


class MaterialReceiptResponse(BaseModel):
    id: str
    receipt_number: str
    purchase_order_id: Optional[str] = None
    supplier_id: Optional[str] = None
    material_id: str
    warehouse_id: Optional[str] = None
    quantity: float
    unit: Optional[str] = None
    received_date: datetime
    batch_number: Optional[str] = None
    invoice_number: Optional[str] = None
    qc_status: str
    remarks: Optional[str] = None

    class Config:
        from_attributes = True


class MaterialIssueCreate(BaseModel):
    sales_order_id: str
    material_id: str
    warehouse_id: Optional[str] = None
    reservation_id: Optional[str] = None
    quantity: float = Field(..., gt=0)
    unit: Optional[str] = "NOS"
    issued_to: Optional[str] = None
    remarks: Optional[str] = None


class MaterialIssueResponse(BaseModel):
    id: str
    issue_number: str
    sales_order_id: str
    material_id: str
    warehouse_id: Optional[str] = None
    reservation_id: Optional[str] = None
    quantity: float
    unit: Optional[str] = None
    issued_date: datetime
    issued_by: Optional[str] = None
    issued_to: Optional[str] = None
    remarks: Optional[str] = None

    class Config:
        from_attributes = True
