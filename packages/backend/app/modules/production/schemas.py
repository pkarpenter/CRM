"""
Production Module — Pydantic Schemas
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


# --- Plan ---
class ProductionPlanBase(BaseModel):
    sales_order_id: str
    original_delivery_date: datetime
    planned_start_date: Optional[datetime] = None
    planned_end_date: Optional[datetime] = None
    assigned_to: Optional[str] = None
    department: Optional[str] = None
    quantity: int = Field(default=1, ge=1)
    remarks: Optional[str] = None


class ProductionPlanCreate(ProductionPlanBase):
    pass


class ProductionPlanUpdate(BaseModel):
    revised_delivery_date: Optional[datetime] = None
    planned_start_date: Optional[datetime] = None
    planned_end_date: Optional[datetime] = None
    actual_start_date: Optional[datetime] = None
    actual_end_date: Optional[datetime] = None
    department: Optional[str] = None
    assigned_to: Optional[str] = None
    remarks: Optional[str] = None
    status: Optional[str] = None


class ProductionPlanResponse(ProductionPlanBase):
    id: str
    status: str
    revised_delivery_date: Optional[datetime] = None
    actual_start_date: Optional[datetime] = None
    actual_end_date: Optional[datetime] = None
    created_at: datetime

    # Enriched sales order & customer context
    sales_order_number: Optional[str] = None
    customer_name: Optional[str] = None
    product_description: Optional[str] = None
    priority: Optional[str] = None
    assigned_user_name: Optional[str] = None

    class Config:
        from_attributes = True


# --- Stage & Log ---
class ProductionStageLogResponse(BaseModel):
    id: str
    stage_id: str
    action: str
    performed_by: str
    performed_at: datetime
    remarks: Optional[str] = None

    class Config:
        from_attributes = True


class ProductionStageResponse(BaseModel):
    id: str
    job_id: str
    stage_name: str
    sequence: int
    status: str
    assigned_to: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    quantity_in: Optional[int] = None
    quantity_out: Optional[int] = None
    hold_hours_total: float = 0.0
    remarks: Optional[str] = None

    class Config:
        from_attributes = True


class ProductionStageActionRequest(BaseModel):
    action: str = Field(..., pattern="^(START|HOLD|RESUME|COMPLETE)$")
    remarks: Optional[str] = None
    quantity_out: Optional[int] = None


# --- Job ---
class ProductionJobCreate(BaseModel):
    sales_order_id: str
    production_plan_id: Optional[str] = None
    quantity: int = Field(default=1, ge=1)
    remarks: Optional[str] = None


class ProductionJobResponse(BaseModel):
    id: str
    job_number: str
    sales_order_id: str
    production_plan_id: Optional[str] = None
    status: str
    current_stage: Optional[str] = None
    quantity: int
    completed_quantity: int
    rework_count: int
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    remarks: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ProductionJobDetailResponse(ProductionJobResponse):
    stages: list[ProductionStageResponse] = []


# --- Output ---
class ProductionOutputCreate(BaseModel):
    job_id: str
    stage_id: Optional[str] = None
    quantity: int = Field(..., gt=0)
    is_good: bool = True
    remarks: Optional[str] = None


class ProductionOutputResponse(ProductionOutputCreate):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True
