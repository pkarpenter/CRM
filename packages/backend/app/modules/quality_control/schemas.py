"""
Quality Control Module — Pydantic Schemas
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


# --- Checklist ---
class QCChecklistItemCreate(BaseModel):
    item_number: int = Field(default=1, ge=1)
    parameter: str = Field(..., min_length=2, max_length=300)
    specification: Optional[str] = None
    method: Optional[str] = None
    acceptance_criteria: Optional[str] = None
    is_critical: bool = False


class QCChecklistItemResponse(QCChecklistItemCreate):
    id: str
    checklist_id: str

    class Config:
        from_attributes = True


class QCChecklistCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    description: Optional[str] = None
    items: list[QCChecklistItemCreate] = []


class QCChecklistResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    is_active: bool
    items: list[QCChecklistItemResponse] = []

    class Config:
        from_attributes = True


# --- Inspection ---
class QCInspectionItemCreate(BaseModel):
    checklist_item_id: Optional[str] = None
    parameter: str
    specification: Optional[str] = None
    observed_value: Optional[str] = None
    is_pass: bool = True
    remarks: Optional[str] = None


class QCInspectionItemResponse(QCInspectionItemCreate):
    id: str
    inspection_id: str

    class Config:
        from_attributes = True


class QCInspectionCreate(BaseModel):
    production_job_id: str
    sales_order_id: str
    checklist_id: Optional[str] = None
    result: str = Field(..., pattern="^(APPROVED|REWORK|REJECTED)$")
    overall_remarks: Optional[str] = None
    rework_reason: Optional[str] = None
    rework_instructions: Optional[str] = None
    items: list[QCInspectionItemCreate] = []


class QCInspectionResponse(BaseModel):
    id: str
    production_job_id: str
    sales_order_id: str
    inspection_number: int
    inspector_id: str
    inspected_at: datetime
    result: str
    overall_remarks: Optional[str] = None
    rework_count: int

    class Config:
        from_attributes = True


class QCInspectionDetailResponse(QCInspectionResponse):
    inspection_items: list[QCInspectionItemResponse] = []


# --- Rework ---
class QCReworkResponse(BaseModel):
    id: str
    inspection_id: str
    production_job_id: str
    rework_number: int
    reason: str
    rework_instructions: Optional[str] = None
    assigned_to: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    status: str

    class Config:
        from_attributes = True
