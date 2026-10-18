"""
Sales Orders Module — Pydantic Schemas
"""

from datetime import datetime
from typing import Optional, Any
from pydantic import BaseModel, Field, model_validator

from app.modules.customers.schemas import CustomerSummary


class SalesOrderItemBase(BaseModel):
    item_number: int = Field(default=1, ge=1)
    description: str = Field(..., min_length=1, max_length=500)
    quantity: float = Field(..., gt=0)
    unit: Optional[str] = "NOS"
    unit_price: Optional[float] = None
    total_price: Optional[float] = None
    specifications: Optional[str] = None
    remarks: Optional[str] = None


class SalesOrderItemCreate(SalesOrderItemBase):
    pass


class SalesOrderItemResponse(SalesOrderItemBase):
    id: str
    sales_order_id: str

    class Config:
        from_attributes = True


class SalesOrderBase(BaseModel):
    customer_id: Optional[str] = None
    title: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = None
    specifications: Optional[str] = None
    priority: str = Field(default="MEDIUM", pattern="^(LOW|MEDIUM|HIGH|URGENT)$")
    original_delivery_date: datetime
    order_date: Optional[datetime] = None
    quantity: int = Field(default=1, ge=1)
    total_amount: Optional[float] = None
    currency: str = "INR"
    customer_po_number: Optional[str] = None
    sales_person: Optional[str] = None
    remarks: Optional[str] = None


class SalesOrderCreate(SalesOrderBase):
    customer_name: Optional[str] = None
    customer_contact: Optional[str] = None
    order_number: Optional[str] = None
    status: Optional[str] = "DRAFT"
    items: list[SalesOrderItemCreate] = []


class SalesOrderUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    specifications: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    original_delivery_date: Optional[datetime] = None
    revised_delivery_date: Optional[datetime] = None
    quantity: Optional[int] = None
    total_amount: Optional[float] = None
    customer_po_number: Optional[str] = None
    sales_person: Optional[str] = None
    remarks: Optional[str] = None
    customer_name: Optional[str] = None
    customer_contact: Optional[str] = None
    order_number: Optional[str] = None
    order_date: Optional[datetime] = None

    @model_validator(mode="before")
    @classmethod
    def check_immutable_fields(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if "order_number" in data and data["order_number"] is not None:
                raise ValueError(
                    "Sales Order Number is a permanent, immutable audit record and cannot be changed through the system under any circumstances. "
                    "This field is strictly locked by ERP/ISO compliance policy. If an extraordinary database correction is required, "
                    "please contact your Database Administrator directly."
                )
            if "order_date" in data and data["order_date"] is not None:
                raise ValueError(
                    "Sales Order Date is a permanent, immutable audit timestamp and cannot be changed through the system under any circumstances. "
                    "This field is strictly locked by ERP/ISO compliance policy. If an extraordinary database correction is required, "
                    "please contact your Database Administrator directly."
                )
        return data


class SalesOrderTransitionRequest(BaseModel):
    to_state: str
    remarks: Optional[str] = None
    metadata: dict = {}


class SalesOrderResponse(SalesOrderBase):
    id: str
    order_number: str
    status: str
    customer_name: Optional[str] = None
    customer_contact: Optional[str] = None
    revised_delivery_date: Optional[datetime] = None
    confirmed_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    created_by: Optional[str] = None
    customer: Optional[CustomerSummary] = None

    class Config:
        from_attributes = True


class SalesOrderDetailResponse(SalesOrderResponse):
    items: list[SalesOrderItemResponse] = []
