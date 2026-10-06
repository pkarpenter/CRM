"""
Masters Module — Pydantic Schemas
"""

from typing import Optional
from pydantic import BaseModel, Field


# --- Material Category ---
class MaterialCategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    display_name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    is_active: bool = True


class MaterialCategoryCreate(MaterialCategoryBase):
    pass


class MaterialCategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    display_name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    is_active: Optional[bool] = None


class MaterialCategoryResponse(MaterialCategoryBase):
    id: str

    class Config:
        from_attributes = True


# --- Unit ---
class UnitBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)
    symbol: str = Field(..., min_length=1, max_length=10)
    description: Optional[str] = None
    is_active: bool = True


class UnitCreate(UnitBase):
    pass


class UnitUpdate(BaseModel):
    name: Optional[str] = None
    symbol: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None


class UnitResponse(UnitBase):
    id: str

    class Config:
        from_attributes = True


# --- Material ---
class MaterialBase(BaseModel):
    code: str = Field(..., min_length=1, max_length=50)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    category_id: Optional[str] = None
    unit_id: Optional[str] = None
    grade: Optional[str] = None
    size: Optional[str] = None
    specification: Optional[str] = None
    hsn_code: Optional[str] = None
    minimum_stock: float = 0.0
    reorder_level: float = 0.0
    is_active: bool = True


class MaterialCreate(MaterialBase):
    pass


class MaterialUpdate(BaseModel):
    code: Optional[str] = None
    name: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[str] = None
    unit_id: Optional[str] = None
    grade: Optional[str] = None
    size: Optional[str] = None
    specification: Optional[str] = None
    hsn_code: Optional[str] = None
    minimum_stock: Optional[float] = None
    reorder_level: Optional[float] = None
    is_active: Optional[bool] = None


class MaterialResponse(MaterialBase):
    id: str
    category: Optional[MaterialCategoryResponse] = None
    unit: Optional[UnitResponse] = None

    class Config:
        from_attributes = True


# --- Supplier ---
class SupplierBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    contact_person: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    mobile: Optional[str] = None
    gst_number: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    payment_terms: Optional[str] = None
    rating: Optional[int] = None
    notes: Optional[str] = None
    is_active: bool = True


class SupplierCreate(SupplierBase):
    pass


class SupplierUpdate(BaseModel):
    name: Optional[str] = None
    contact_person: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    mobile: Optional[str] = None
    gst_number: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    payment_terms: Optional[str] = None
    rating: Optional[int] = None
    notes: Optional[str] = None
    is_active: Optional[bool] = None


class SupplierResponse(SupplierBase):
    id: str

    class Config:
        from_attributes = True


# --- Warehouse ---
class WarehouseBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    code: str = Field(..., min_length=1, max_length=20)
    address: Optional[str] = None
    is_active: bool = True


class WarehouseCreate(WarehouseBase):
    pass


class WarehouseUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    address: Optional[str] = None
    is_active: Optional[bool] = None


class WarehouseResponse(WarehouseBase):
    id: str

    class Config:
        from_attributes = True


# --- Storage Location ---
class StorageLocationBase(BaseModel):
    warehouse_id: str
    code: str = Field(..., min_length=1, max_length=50)
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    is_active: bool = True


class StorageLocationCreate(StorageLocationBase):
    pass


class StorageLocationUpdate(BaseModel):
    warehouse_id: Optional[str] = None
    code: Optional[str] = None
    name: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None


class StorageLocationResponse(StorageLocationBase):
    id: str
    warehouse: Optional[WarehouseResponse] = None

    class Config:
        from_attributes = True


# --- Production Stage Master ---
class ProductionStageMasterBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    display_name: str = Field(..., min_length=1, max_length=100)
    sequence: int
    description: Optional[str] = None
    estimated_hours: float = 0.0
    department_id: Optional[str] = None
    is_active: bool = True


class ProductionStageMasterCreate(ProductionStageMasterBase):
    pass


class ProductionStageMasterUpdate(BaseModel):
    name: Optional[str] = None
    display_name: Optional[str] = None
    sequence: Optional[int] = None
    description: Optional[str] = None
    estimated_hours: Optional[float] = None
    department_id: Optional[str] = None
    is_active: Optional[bool] = None


class ProductionStageMasterResponse(ProductionStageMasterBase):
    id: str

    class Config:
        from_attributes = True
