"""
Purchase Module — Pydantic Schemas
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict, field_validator

from app.modules.masters.schemas import MaterialResponse, SupplierResponse


# --- PR Status Constants ---
PURCHASE_STATUS_PURCHASE_REQUIRED = "Purchase Required"
PURCHASE_STATUS_RFQ_SENT = "RFQ Sent"
PURCHASE_STATUS_QUOTATION_RECEIVED = "Quotation Received"
PURCHASE_STATUS_PO_PENDING = "PO Pending"
PURCHASE_STATUS_PO_RELEASED = "PO Released"
PURCHASE_STATUS_MATERIAL_IN_TRANSIT = "Material In Transit"
PURCHASE_STATUS_MATERIAL_RECEIVED = "Material Received"
PURCHASE_STATUS_QC_PENDING = "QC/Inspection Pending"
PURCHASE_STATUS_ACCEPTED = "Accepted"
PURCHASE_STATUS_REJECTED = "Rejected"

VALID_PURCHASE_STATUSES = [
    PURCHASE_STATUS_PURCHASE_REQUIRED,
    PURCHASE_STATUS_RFQ_SENT,
    PURCHASE_STATUS_QUOTATION_RECEIVED,
    PURCHASE_STATUS_PO_PENDING,
    PURCHASE_STATUS_PO_RELEASED,
    PURCHASE_STATUS_MATERIAL_IN_TRANSIT,
    PURCHASE_STATUS_MATERIAL_RECEIVED,
    PURCHASE_STATUS_QC_PENDING,
    PURCHASE_STATUS_ACCEPTED,
    PURCHASE_STATUS_REJECTED,
]


# --- PR Items ---
class PRItemCreate(BaseModel):
    material_id: str
    required_quantity: float = Field(..., gt=0)
    available_quantity: Optional[float] = 0.0
    shortage_quantity: Optional[float] = None
    unit: Optional[str] = "NOS"
    required_by_date: Optional[datetime] = None
    supplier_id: Optional[str] = None
    remarks: Optional[str] = None


class PRItemUpdate(BaseModel):
    required_quantity: Optional[float] = None
    available_quantity: Optional[float] = None
    shortage_quantity: Optional[float] = None
    unit: Optional[str] = None
    required_by_date: Optional[datetime] = None
    supplier_id: Optional[str] = None
    purchase_order_id: Optional[str] = None
    po_number: Optional[str] = None
    po_date: Optional[datetime] = None
    expected_inward_date: Optional[datetime] = None
    actual_inward_date: Optional[datetime] = None
    remarks: Optional[str] = None


class PRItemStatusUpdate(BaseModel):
    status: str
    remarks: str = Field(..., description="Mandatory reason or remarks for status update")
    supplier_id: Optional[str] = None
    po_number: Optional[str] = None
    po_date: Optional[datetime] = None
    expected_inward_date: Optional[datetime] = None
    actual_inward_date: Optional[datetime] = None
    rejected_quantity: Optional[float] = None
    rejection_reason: Optional[str] = None

    @field_validator("remarks")
    @classmethod
    def validate_remarks_not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Reason / remarks is required when updating status")
        return v.strip()


class PRItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    requirement_id: str
    material_id: str
    required_quantity: float
    available_quantity: float = 0.0
    shortage_quantity: float = 0.0
    unit: Optional[str] = "NOS"
    required_by_date: Optional[datetime] = None
    supplier_id: Optional[str] = None
    purchase_order_id: Optional[str] = None
    po_number: Optional[str] = None
    po_date: Optional[datetime] = None
    expected_inward_date: Optional[datetime] = None
    actual_inward_date: Optional[datetime] = None
    status: str = "Purchase Required"
    rejected_quantity: float = 0.0
    reopened_from_item_id: Optional[str] = None
    remarks: Optional[str] = None
    material: Optional[MaterialResponse] = None
    supplier: Optional[SupplierResponse] = None


# --- PR Header ---
class PRCreate(BaseModel):
    sales_order_id: Optional[str] = None
    is_manual: bool = False
    order_type: str = "SHORTAGE_BASED"
    bom_header_id: Optional[str] = None
    store_check_id: Optional[str] = None
    required_by_date: Optional[datetime] = None
    remarks: Optional[str] = None
    items: list[PRItemCreate] = []


class PRUpdate(BaseModel):
    required_by_date: Optional[datetime] = None
    remarks: Optional[str] = None
    status: Optional[str] = None


class PRStatusHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    requirement_id: Optional[str] = None
    item_id: Optional[str] = None
    from_status: Optional[str] = None
    to_status: str
    changed_by: str
    changed_at: datetime
    remarks: Optional[str] = None


class PRResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    pr_number: Optional[str] = None
    sequence_number: int = 1
    sales_order_id: Optional[str] = None
    is_manual: bool = False
    order_type: str = "SHORTAGE_BASED"
    bom_header_id: Optional[str] = None
    store_check_id: Optional[str] = None
    status: str
    required_by_date: Optional[datetime] = None
    remarks: Optional[str] = None
    created_at: datetime
    items: list[PRItemResponse] = []
    status_history: list[PRStatusHistoryResponse] = []


# --- Material Shortage Dashboard Item (Module 5 Specification) ---
class MaterialShortageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str  # Requirement item ID
    pr_id: str
    pr_number: str
    sales_order_id: Optional[str] = None
    sales_order_number: Optional[str] = None
    sales_order_date: Optional[datetime] = None
    customer_id: Optional[str] = None
    customer_name: Optional[str] = None
    is_manual: Optional[bool] = False
    order_type: Optional[str] = "SHORTAGE_BASED"
    material_id: str
    material_code: Optional[str] = None
    material_name: Optional[str] = None
    material_grade: Optional[str] = None
    material_size: Optional[str] = None
    required_quantity: float
    available_quantity: float
    shortage_quantity: float
    unit: Optional[str] = "NOS"
    required_by_date: Optional[datetime] = None
    supplier_id: Optional[str] = None
    supplier_name: Optional[str] = None
    purchase_order_id: Optional[str] = None
    po_number: Optional[str] = None
    po_date: Optional[datetime] = None
    expected_inward_date: Optional[datetime] = None
    actual_inward_date: Optional[datetime] = None
    status: str  # Purchase Status (10 states)
    delay_days: int = 0
    is_delayed: bool = False
    rejected_quantity: float = 0.0
    remarks: Optional[str] = None


# --- PO ---
class POItemCreate(BaseModel):
    material_id: str
    quantity: float = Field(..., gt=0)
    unit: Optional[str] = "NOS"
    unit_price: float = Field(..., ge=0)
    remarks: Optional[str] = None


class POItemUpdate(BaseModel):
    quantity: Optional[float] = None
    unit_price: Optional[float] = None
    received_quantity: Optional[float] = None
    remarks: Optional[str] = None


class POItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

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


class POCreate(BaseModel):
    supplier_id: str
    sales_order_id: Optional[str] = None
    requirement_id: Optional[str] = None
    expected_delivery_date: Optional[datetime] = None
    payment_terms: Optional[str] = None
    remarks: Optional[str] = None
    items: list[POItemCreate] = []


class POUpdate(BaseModel):
    supplier_id: Optional[str] = None
    expected_delivery_date: Optional[datetime] = None
    actual_delivery_date: Optional[datetime] = None
    payment_terms: Optional[str] = None
    remarks: Optional[str] = None


class POStatusHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    from_status: Optional[str] = None
    to_status: str
    changed_by: str
    changed_at: datetime
    remarks: Optional[str] = None


class POResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    po_number: str
    sequence_number: int = 1
    supplier_id: str
    sales_order_id: Optional[str] = None
    sales_order_number: Optional[str] = None
    sales_order_date: Optional[datetime] = None
    requirement_id: Optional[str] = None
    indent_number: Optional[str] = None
    status: str
    order_date: datetime
    expected_delivery_date: Optional[datetime] = None
    actual_delivery_date: Optional[datetime] = None
    total_amount: Optional[float] = None
    currency: str = "INR"
    payment_terms: Optional[str] = None
    remarks: Optional[str] = None
    created_at: datetime
    supplier: Optional[SupplierResponse] = None
    items: list[POItemResponse] = []


class PODetailResponse(POResponse):
    items: list[POItemResponse] = []
    status_history: list[POStatusHistoryResponse] = []


class POStatusUpdateRequest(BaseModel):
    to_status: str
    remarks: Optional[str] = None


# --- Inward / Receipt Request ---
class PurchaseInwardRequest(BaseModel):
    warehouse_id: Optional[str] = None
    quantity: Optional[float] = None
    batch_number: Optional[str] = None
    invoice_number: Optional[str] = None
    remarks: Optional[str] = None


# --- Rejection Request ---
class PurchaseRejectionRequest(BaseModel):
    rejected_quantity: float = Field(..., gt=0)
    rejection_reason: str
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


class SupplierQuotationUpdate(BaseModel):
    quantity: Optional[float] = None
    unit_price: Optional[float] = None
    delivery_days: Optional[int] = None
    validity_days: Optional[int] = None
    status: Optional[str] = None
    remarks: Optional[str] = None


class SupplierQuotationResponse(SupplierQuotationCreate):
    model_config = ConfigDict(from_attributes=True)

    id: str
    total_price: float
    status: str
    created_at: datetime
    supplier: Optional[SupplierResponse] = None
    material: Optional[MaterialResponse] = None


# --- Dashboard KPI Summary ---
class PurchaseDashboardSummary(BaseModel):
    total_shortages: int = 0
    purchase_required_count: int = 0
    rfq_sent_count: int = 0
    quotation_received_count: int = 0
    po_pending_count: int = 0
    po_released_count: int = 0
    in_transit_count: int = 0
    material_received_count: int = 0
    qc_pending_count: int = 0
    accepted_count: int = 0
    rejected_count: int = 0
    delayed_count: int = 0
    total_po_value: float = 0.0
