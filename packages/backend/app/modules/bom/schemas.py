"""
BOM Module — Pydantic Schemas
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field

from app.modules.masters.schemas import MaterialResponse


class BOMItemBase(BaseModel):
    item_number: int = Field(default=1, ge=1)
    material_id: str
    description: Optional[str] = None
    grade: Optional[str] = None
    size: Optional[str] = None
    required_quantity: float = Field(..., gt=0)
    unit: Optional[str] = "NOS"
    remarks: Optional[str] = None


class BOMItemCreate(BOMItemBase):
    pass


class BOMItemResponse(BOMItemBase):
    id: str
    bom_header_id: str
    available_stock: float = 0.0
    reserved_stock: float = 0.0
    shortage: float = 0.0
    availability_status: str = "NOT_AVAILABLE"
    material: Optional[MaterialResponse] = None

    class Config:
        from_attributes = True


class BOMHeaderBase(BaseModel):
    sales_order_id: str
    remarks: Optional[str] = None


class BOMHeaderCreate(BOMHeaderBase):
    items: list[BOMItemCreate] = []


class BOMHeaderUpdate(BaseModel):
    remarks: Optional[str] = None


class BOMHeaderResponse(BOMHeaderBase):
    id: str
    bom_number: str
    status: str
    version: int
    is_validated: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class BOMHeaderDetailResponse(BOMHeaderResponse):
    items: list[BOMItemResponse] = []


class BOMStoreCheckItem(BaseModel):
    material_id: str
    material_code: str
    material_name: str
    required_quantity: float
    current_stock: float
    reserved_stock: float
    free_stock: float
    shortage: float
    status: str  # AVAILABLE, PARTIAL, SHORTAGE


class BOMStoreCheckResult(BaseModel):
    bom_id: str
    has_shortage: bool
    total_items: int
    shortage_items_count: int
    items: list[BOMStoreCheckItem]
