"""
Design Module — Pydantic Schemas
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class DrawingApprovalRequest(BaseModel):
    action: str = Field(..., pattern="^(APPROVED|REVISION_REQUIRED)$")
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


class DrawingCreate(BaseModel):
    sales_order_id: str
    drawing_number: str = Field(..., min_length=2, max_length=50)
    title: str = Field(..., min_length=2, max_length=500)
    description: Optional[str] = None
    initial_file_path: Optional[str] = None
    initial_file_name: Optional[str] = None
    notes: Optional[str] = None


class DrawingUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None


class DrawingResponse(BaseModel):
    id: str
    drawing_number: str
    sales_order_id: str
    title: str
    description: Optional[str] = None
    current_revision: str
    status: str
    created_at: datetime
    updated_at: datetime
    revisions: list[DrawingRevisionResponse] = []

    class Config:
        from_attributes = True
