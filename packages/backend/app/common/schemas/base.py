"""Common schemas — standard API response wrappers and pagination."""

from datetime import datetime
from typing import Any, Generic, Optional, TypeVar
from uuid import UUID

from pydantic import BaseModel, Field

T = TypeVar("T")


class ApiResponse(BaseModel, Generic[T]):
    """Standard success response envelope."""
    success: bool = True
    data: T
    message: str = ""
    request_id: str = ""


class ApiListResponse(BaseModel, Generic[T]):
    """Paginated list response."""
    success: bool = True
    data: list[T]
    total: int
    page: int
    page_size: int
    total_pages: int
    message: str = ""
    request_id: str = ""


class ApiErrorDetail(BaseModel):
    """Error detail in API error response."""
    code: str
    message: str
    details: dict[str, Any] = {}


class ApiErrorResponse(BaseModel):
    """Standard error response envelope."""
    success: bool = False
    error: ApiErrorDetail
    request_id: str = ""


class PaginationParams(BaseModel):
    """Query parameters for paginated endpoints."""
    page: int = Field(default=1, ge=1, description="Page number (1-indexed)")
    page_size: int = Field(default=20, ge=1, le=100, description="Items per page")

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size


class SortParams(BaseModel):
    """Query parameters for sorting."""
    sort_by: str = "created_at"
    sort_order: str = Field(default="desc", pattern="^(asc|desc)$")


class DateRangeFilter(BaseModel):
    """Date range filter parameters."""
    date_from: Optional[datetime] = None
    date_to: Optional[datetime] = None


class IdResponse(BaseModel):
    """Response containing only an ID (for create operations)."""
    id: str


class MessageResponse(BaseModel):
    """Simple message response."""
    message: str


class BaseTimestampSchema(BaseModel):
    """Base schema with timestamp fields."""
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
