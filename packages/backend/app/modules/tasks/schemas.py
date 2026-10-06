"""
Tasks Module — Pydantic Schemas
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class TaskBase(BaseModel):
    sales_order_id: str
    department_id: Optional[str] = None
    task_type: str = Field(..., min_length=1, max_length=50)
    stage: Optional[str] = None
    priority: str = Field(default="MEDIUM", pattern="^(LOW|MEDIUM|HIGH|URGENT)$")
    title: Optional[str] = None
    remarks: Optional[str] = None
    allowed_days: int = Field(default=2, ge=0)


class TaskCreate(TaskBase):
    assigned_to: Optional[str] = None
    target_date: Optional[datetime] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    remarks: Optional[str] = None
    priority: Optional[str] = None
    target_date: Optional[datetime] = None
    allowed_days: Optional[int] = None


class TaskAssignRequest(BaseModel):
    assigned_to: str


class TaskStatusUpdateRequest(BaseModel):
    status: Optional[str] = None
    remarks: Optional[str] = None
    result: Optional[str] = None


class TaskCompleteRequest(BaseModel):
    result: Optional[str] = None
    remarks: Optional[str] = None


class TaskHoldRequest(BaseModel):
    reason: str = Field(..., min_length=3)
    expected_resume_date: Optional[datetime] = None
    remarks: Optional[str] = None


class TaskResumeRequest(BaseModel):
    remarks: Optional[str] = None


class HoldResponse(BaseModel):
    id: str
    task_id: str
    hold_date: datetime
    reason: str
    hold_by: str
    expected_resume_date: Optional[datetime] = None
    resume_date: Optional[datetime] = None
    resume_by: Optional[str] = None
    hold_duration_hours: Optional[float] = None
    remarks: Optional[str] = None
    is_active: bool

    class Config:
        from_attributes = True


class TaskResponse(TaskBase):
    id: str
    status: str
    assigned_to: Optional[str] = None
    assigned_at: Optional[datetime] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    target_date: Optional[datetime] = None
    hold_days_total: float
    delay_days: int
    result: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TaskDetailResponse(TaskResponse):
    holds: list[HoldResponse] = []
