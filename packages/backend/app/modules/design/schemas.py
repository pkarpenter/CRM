
"""
Design Module — Pydantic Schemas
"""

from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, Field


class DrawingApprovalRequest(BaseModel):
    action: str = Field(..., description="Action: APPROVED, REVISION_REQUIRED, etc.")
    comments: Optional[str] = None


class DrawingApprovalResponse(BaseModel):
    id: str
    revision_id: str
    action: str
    comments: Optional[str] = None
    approved_by: str
    approved_at: datetime

    class Config:
        from_attributes = True


class DrawingRevisionCreate(BaseModel):
    revision_number: Optional[str] = None
    file_path: Optional[str] = None
    file_name: Optional[str] = None
    file_size: Optional[int] = None
    notes: Optional[str] = None


class DrawingRevisionResponse(BaseModel):
    id: str
    drawing_id: str
    revision_number: str
    file_path: Optional[str] = None
    file_name: Optional[str] = None
    file_size: Optional[int] = None
    notes: Optional[str] = None
    uploaded_by: Optional[str] = None
    uploaded_at: Optional[datetime] = None
    approvals: list[DrawingApprovalResponse] = []

    class Config:
        from_attributes = True


class DesignDocumentCreate(BaseModel):
    doc_type: str = Field(..., description="Type of document: GA Drawing, Fabrication Drawing, Customer Drawing, Technical Documents, Revised Drawings")
    file_name: str
    file_url: Optional[str] = None
    file_size: Optional[int] = None
    file_type: Optional[str] = None
    revision: Optional[str] = "Rev A"
    notes: Optional[str] = None
    uploaded_by: Optional[str] = None


class DesignDocumentResponse(BaseModel):
    id: str
    drawing_id: str
    doc_type: str
    file_name: str
    file_url: Optional[str] = None
    file_size: Optional[int] = None
    file_type: Optional[str] = None
    revision: Optional[str] = "Rev A"
    notes: Optional[str] = None
    uploaded_by: Optional[str] = None
    uploaded_at: datetime
    created_at: datetime

    class Config:
        from_attributes = True


class DrawingCreate(BaseModel):
    sales_order_id: Optional[str] = None
    drawing_number: str = Field(..., min_length=2, max_length=100)
    title: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = None
    customer_name: Optional[str] = None
    product_description: Optional[str] = None
    quantity: Optional[float] = 1.0
    assigned_to: Optional[str] = None
    design_start_date: Optional[datetime] = None
    target_completion_date: Optional[datetime] = None
    actual_completion_date: Optional[datetime] = None
    current_revision: Optional[str] = "Rev A"
    status: Optional[str] = "Pending"
    initial_file_path: Optional[str] = None
    initial_file_name: Optional[str] = None
    notes: Optional[str] = None
    documents: Optional[list[DesignDocumentCreate]] = None


class DrawingUpdate(BaseModel):
    sales_order_id: Optional[str] = None
    drawing_number: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    customer_name: Optional[str] = None
    product_description: Optional[str] = None
    quantity: Optional[float] = None
    assigned_to: Optional[str] = None
    design_start_date: Optional[datetime] = None
    target_completion_date: Optional[datetime] = None
    actual_completion_date: Optional[datetime] = None
    current_revision: Optional[str] = None
    status: Optional[str] = None


class DrawingResponse(BaseModel):
    id: str
    drawing_number: str
    sales_order_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    customer_name: Optional[str] = None
    product_description: Optional[str] = None
    quantity: Optional[float] = 1.0
    assigned_to: Optional[str] = None
    design_start_date: Optional[datetime] = None
    target_completion_date: Optional[datetime] = None
    actual_completion_date: Optional[datetime] = None
    current_revision: str
    status: str
    created_at: datetime
    updated_at: datetime
    revisions: list[DrawingRevisionResponse] = []
    documents: list[DesignDocumentResponse] = []

    class Config:
        from_attributes = True


class DrawingRevisionCycleResponse(BaseModel):

    id: str
    drawing_id: str
    revision_number: str
    cycle_number: int
    start_time: datetime
    review_time: datetime
    duration_hours: float
    action: str
    comments: Optional[str] = None
    reviewer_id: Optional[str] = None

    class Config:
        from_attributes = True

