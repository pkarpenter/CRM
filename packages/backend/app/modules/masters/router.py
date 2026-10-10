"""
Masters Module — API Router
"""

from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiListResponse, ApiResponse, MessageResponse
from app.core.database import get_db
from app.core.permissions import Permissions
from app.modules.auth.dependencies import require_permission
from app.modules.auth.models import User
from app.modules.masters.schemas import (
    MaterialCategoryCreate,
    MaterialCategoryResponse,
    MaterialCategoryUpdate,
    MaterialCreate,
    MaterialResponse,
    MaterialUpdate,
    ProductionStageMasterCreate,
    ProductionStageMasterResponse,
    ProductionStageMasterUpdate,
    StorageLocationCreate,
    StorageLocationResponse,
    SupplierCreate,
    SupplierResponse,
    SupplierUpdate,
    UnitCreate,
    UnitResponse,
    UnitUpdate,
    WarehouseCreate,
    WarehouseResponse,
    WarehouseUpdate,
)
from app.modules.masters.service import MasterService

router = APIRouter(prefix="/masters", tags=["Masters"])


# --- Categories ---
@router.get("/categories", response_model=ApiResponse[list[MaterialCategoryResponse]])
async def list_categories(
    active_only: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_VIEW)),
):
    service = MasterService(db)
    items = await service.list_categories(active_only)
    return ApiResponse(data=[MaterialCategoryResponse.model_validate(c) for c in items])


@router.post("/categories", response_model=ApiResponse[MaterialCategoryResponse], status_code=status.HTTP_201_CREATED)
async def create_category(
    data: MaterialCategoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_MANAGE)),
):
    service = MasterService(db)
    cat = await service.create_category(data)
    return ApiResponse(data=MaterialCategoryResponse.model_validate(cat), message="Category created")


@router.put("/categories/{cat_id}", response_model=ApiResponse[MaterialCategoryResponse])
async def update_category(
    cat_id: str,
    data: MaterialCategoryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_MANAGE)),
):
    service = MasterService(db)
    cat = await service.update_category(cat_id, data)
    return ApiResponse(data=MaterialCategoryResponse.model_validate(cat), message="Category updated")


# --- Units ---
@router.get("/units", response_model=ApiResponse[list[UnitResponse]])
async def list_units(
    active_only: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_VIEW)),
):
    service = MasterService(db)
    items = await service.list_units(active_only)
    return ApiResponse(data=[UnitResponse.model_validate(u) for u in items])


@router.post("/units", response_model=ApiResponse[UnitResponse], status_code=status.HTTP_201_CREATED)
async def create_unit(
    data: UnitCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_MANAGE)),
):
    service = MasterService(db)
    unit = await service.create_unit(data)
    return ApiResponse(data=UnitResponse.model_validate(unit), message="Unit created")


# --- Materials ---
@router.get("/materials", response_model=ApiListResponse[MaterialResponse])
async def list_materials(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: Optional[str] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    active_only: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_VIEW)),
):
    service = MasterService(db)
    items, total = await service.list_materials(
        page=page,
        page_size=page_size,
        search=search,
        category_id=category_id,
        active_only=active_only,
    )
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[MaterialResponse.model_validate(m) for m in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("/materials", response_model=ApiResponse[MaterialResponse], status_code=status.HTTP_201_CREATED)
async def create_material(
    data: MaterialCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_MANAGE)),
):
    service = MasterService(db)
    mat = await service.create_material(data, created_by=current_user.id)
    return ApiResponse(data=MaterialResponse.model_validate(mat), message="Material created")


@router.get("/materials/{mat_id}", response_model=ApiResponse[MaterialResponse])
async def get_material(
    mat_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_VIEW)),
):
    service = MasterService(db)
    mat = await service.get_material(mat_id)
    return ApiResponse(data=MaterialResponse.model_validate(mat))


@router.put("/materials/{mat_id}", response_model=ApiResponse[MaterialResponse])
async def update_material(
    mat_id: str,
    data: MaterialUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_MANAGE)),
):
    service = MasterService(db)
    mat = await service.update_material(mat_id, data, updated_by=current_user.id)
    return ApiResponse(data=MaterialResponse.model_validate(mat), message="Material updated")


@router.delete("/materials/{mat_id}", response_model=ApiResponse[MessageResponse])
async def delete_material(
    mat_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_MANAGE)),
):
    service = MasterService(db)
    await service.delete_material(mat_id, deleted_by=current_user.id)
    return ApiResponse(data=MessageResponse(message="Material deleted"))


# --- Suppliers ---
@router.get("/suppliers", response_model=ApiListResponse[SupplierResponse])
async def list_suppliers(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: Optional[str] = Query(default=None),
    active_only: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_VIEW)),
):
    service = MasterService(db)
    items, total = await service.list_suppliers(page=page, page_size=page_size, search=search, active_only=active_only)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[SupplierResponse.model_validate(s) for s in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("/suppliers", response_model=ApiResponse[SupplierResponse], status_code=status.HTTP_201_CREATED)
async def create_supplier(
    data: SupplierCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_MANAGE)),
):
    service = MasterService(db)
    sup = await service.create_supplier(data, created_by=current_user.id)
    return ApiResponse(data=SupplierResponse.model_validate(sup), message="Supplier created")


# --- Warehouses ---
@router.get("/warehouses", response_model=ApiResponse[list[WarehouseResponse]])
async def list_warehouses(
    active_only: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_VIEW)),
):
    service = MasterService(db)
    items = await service.list_warehouses(active_only)
    return ApiResponse(data=[WarehouseResponse.model_validate(w) for w in items])


@router.post("/warehouses", response_model=ApiResponse[WarehouseResponse], status_code=status.HTTP_201_CREATED)
async def create_warehouse(
    data: WarehouseCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_MANAGE)),
):
    service = MasterService(db)
    wh = await service.create_warehouse(data)
    return ApiResponse(data=WarehouseResponse.model_validate(wh), message="Warehouse created")


# --- Storage Locations ---
@router.get("/storage-locations", response_model=ApiResponse[list[StorageLocationResponse]])
async def list_storage_locations(
    warehouse_id: Optional[str] = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_VIEW)),
):
    service = MasterService(db)
    items = await service.list_locations(warehouse_id)
    return ApiResponse(data=[StorageLocationResponse.model_validate(loc) for loc in items])


@router.post("/storage-locations", response_model=ApiResponse[StorageLocationResponse], status_code=status.HTTP_201_CREATED)
async def create_storage_location(
    data: StorageLocationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_MANAGE)),
):
    service = MasterService(db)
    loc = await service.create_location(data)
    return ApiResponse(data=StorageLocationResponse.model_validate(loc), message="Storage location created")


# --- Production Stages ---
@router.get("/production-stages", response_model=ApiResponse[list[ProductionStageMasterResponse]])
async def list_production_stages(
    active_only: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_VIEW)),
):
    service = MasterService(db)
    items = await service.list_stages(active_only)
    return ApiResponse(data=[ProductionStageMasterResponse.model_validate(s) for s in items])


@router.post("/production-stages", response_model=ApiResponse[ProductionStageMasterResponse], status_code=status.HTTP_201_CREATED)
async def create_production_stage(
    data: ProductionStageMasterCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_MANAGE)),
):
    service = MasterService(db)
    st = await service.create_stage(data)
    return ApiResponse(data=ProductionStageMasterResponse.model_validate(st), message="Production stage created")


# --- Dropdowns for Fast BOM Item Selection ---
@router.get("/dropdowns/grades", response_model=ApiResponse[list[str]])
async def get_grades_dropdown(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_VIEW)),
):
    service = MasterService(db)
    grades = await service.get_distinct_grades()
    return ApiResponse(data=grades)


@router.get("/dropdowns/sizes", response_model=ApiResponse[list[str]])
async def get_sizes_dropdown(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_VIEW)),
):
    service = MasterService(db)
    sizes = await service.get_distinct_sizes()
    return ApiResponse(data=sizes)


@router.get("/dropdowns/materials", response_model=ApiResponse[list[dict]])
async def get_materials_dropdown(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.MASTERS_VIEW)),
):
    service = MasterService(db)
    materials = await service.list_materials_dropdown()
    return ApiResponse(data=materials)

