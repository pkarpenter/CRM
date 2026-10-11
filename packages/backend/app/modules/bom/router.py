"""
BOM Module — API Router
"""

from typing import Optional
from fastapi import APIRouter, BackgroundTasks, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiListResponse, ApiResponse
from app.core.database import get_db
from app.core.permissions import Permissions
from app.modules.auth.dependencies import require_permission
from app.modules.auth.models import User
from app.modules.bom.schemas import (
    BOMHeaderCreate,
    BOMHeaderDetailResponse,
    BOMHeaderResponse,
    BOMHeaderUpdate,
    BOMStoreCheckResult,
)
from app.modules.bom.service import BOMService

router = APIRouter(prefix="/bom", tags=["BOM"])


@router.get("", response_model=ApiListResponse[BOMHeaderResponse])
async def list_boms(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.BOM_VIEW)),
):
    service = BOMService(db)
    items, total = await service.list_boms(page, page_size)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[BOMHeaderResponse.model_validate(b) for b in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("", response_model=ApiResponse[BOMHeaderDetailResponse], status_code=status.HTTP_201_CREATED)
async def create_bom(
    data: BOMHeaderCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.BOM_CREATE)),
):
    service = BOMService(db)
    bom = await service.create_bom(data, user_id=current_user.id)
    return ApiResponse(data=BOMHeaderDetailResponse.model_validate(bom), message="BOM created successfully")


@router.get("/sales-order/{sales_order_id}", response_model=ApiResponse[Optional[BOMHeaderDetailResponse]])
async def get_bom_by_order(
    sales_order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.BOM_VIEW)),
):
    service = BOMService(db)
    cached = service.get_cached_bom_by_order(sales_order_id)
    if cached is not None:
        return ApiResponse(data=cached)
    bom = await service.get_bom_by_order(sales_order_id)
    return ApiResponse(data=BOMHeaderDetailResponse.model_validate(bom) if bom else None)


@router.get("/{bom_id}", response_model=ApiResponse[BOMHeaderDetailResponse])
async def get_bom(
    bom_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.BOM_VIEW)),
):
    service = BOMService(db)
    cached = service.get_cached_bom(bom_id)
    if cached is not None:
        return ApiResponse(data=cached)
    bom = await service.get_bom(bom_id)
    return ApiResponse(data=BOMHeaderDetailResponse.model_validate(bom))


@router.put("/{bom_id}", response_model=ApiResponse[BOMHeaderDetailResponse])
async def update_bom(
    bom_id: str,
    data: BOMHeaderUpdate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.BOM_EDIT)),
):
    service = BOMService(db)
    bom = await service.update_bom_fast(bom_id, data, user_id=current_user.id, background_tasks=background_tasks)
    return ApiResponse(data=bom, message="BOM updated")


@router.post("/{bom_id}/store-check", response_model=ApiResponse[BOMStoreCheckResult])
async def run_store_check(
    bom_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.BOM_STORE_CHECK)),
):
    service = BOMService(db)
    result = await service.run_store_check(bom_id)
    return ApiResponse(data=result, message="Store check completed")


@router.post("/{bom_id}/complete", response_model=ApiResponse[BOMHeaderDetailResponse])
async def complete_bom(
    bom_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.BOM_EDIT)),
):
    service = BOMService(db)
    bom = await service.complete_bom(bom_id, user_id=current_user.id)
    return ApiResponse(
        data=BOMHeaderDetailResponse.model_validate(bom),
        message="BOM marked Completed and order automatically routed to STORE",
    )


@router.post("/{bom_id}/approve", response_model=ApiResponse[BOMHeaderDetailResponse])
async def approve_bom(
    bom_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.BOM_APPROVE)),
):
    service = BOMService(db)
    bom = await service.approve_bom(bom_id, user_id=current_user.id)
    return ApiResponse(
        data=BOMHeaderDetailResponse.model_validate(bom),
        message="BOM approved successfully",
    )

