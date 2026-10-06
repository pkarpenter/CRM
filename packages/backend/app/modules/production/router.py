"""
Production Module — API Router
"""

from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiListResponse, ApiResponse
from app.core.database import get_db
from app.core.permissions import Permissions
from app.modules.auth.dependencies import require_permission
from app.modules.auth.models import User
from app.modules.production.schemas import (
    ProductionJobCreate,
    ProductionJobDetailResponse,
    ProductionJobResponse,
    ProductionOutputCreate,
    ProductionOutputResponse,
    ProductionPlanCreate,
    ProductionPlanResponse,
    ProductionPlanUpdate,
    ProductionStageActionRequest,
    ProductionStageResponse,
)
from app.modules.production.service import ProductionService

router = APIRouter(prefix="/production", tags=["Production"])


# --- Plans ---
@router.post("/plans", response_model=ApiResponse[ProductionPlanResponse], status_code=status.HTTP_201_CREATED)
async def create_plan(
    data: ProductionPlanCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PLANNING_CREATE)),
):
    service = ProductionService(db)
    plan = await service.create_plan(data, user_id=current_user.id)
    return ApiResponse(data=ProductionPlanResponse.model_validate(plan), message="Production plan created")


@router.get("/plans", response_model=ApiListResponse[ProductionPlanResponse])
async def list_plans(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PLANNING_VIEW)),
):
    service = ProductionService(db)
    items, total = await service.list_plans(page, page_size)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[ProductionPlanResponse.model_validate(p) for p in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.put("/plans/{plan_id}", response_model=ApiResponse[ProductionPlanResponse])
async def update_plan(
    plan_id: str,
    data: ProductionPlanUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PLANNING_EDIT)),
):
    service = ProductionService(db)
    plan = await service.update_plan(plan_id, data, user_id=current_user.id)
    return ApiResponse(data=ProductionPlanResponse.model_validate(plan), message="Production plan updated")


# --- Jobs ---
@router.post("/jobs", response_model=ApiResponse[ProductionJobDetailResponse], status_code=status.HTTP_201_CREATED)
async def create_job(
    data: ProductionJobCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PRODUCTION_START_JOB)),
):
    service = ProductionService(db)
    job = await service.create_job(data, user_id=current_user.id)
    return ApiResponse(data=ProductionJobDetailResponse.model_validate(job), message="Production job started")


@router.get("/jobs", response_model=ApiListResponse[ProductionJobResponse])
async def list_jobs(
    sales_order_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PRODUCTION_VIEW)),
):
    service = ProductionService(db)
    items, total = await service.list_jobs(sales_order_id, status, page, page_size)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[ProductionJobResponse.model_validate(j) for j in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/jobs/{job_id}", response_model=ApiResponse[ProductionJobDetailResponse])
async def get_job(
    job_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PRODUCTION_VIEW)),
):
    service = ProductionService(db)
    job = await service.get_job(job_id)
    return ApiResponse(data=ProductionJobDetailResponse.model_validate(job))


# --- Stage Action ---
@router.post("/stages/{stage_id}/action", response_model=ApiResponse[ProductionStageResponse])
async def perform_stage_action(
    stage_id: str,
    data: ProductionStageActionRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PRODUCTION_UPDATE_STAGE)),
):
    service = ProductionService(db)
    stage = await service.perform_stage_action(stage_id, data, user_id=current_user.id)
    return ApiResponse(data=ProductionStageResponse.model_validate(stage), message=f"Stage {data.action.lower()}ed")


# --- Output ---
@router.post("/outputs", response_model=ApiResponse[ProductionOutputResponse], status_code=status.HTTP_201_CREATED)
async def record_output(
    data: ProductionOutputCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PRODUCTION_LOG_OUTPUT)),
):
    service = ProductionService(db)
    output = await service.record_output(data, user_id=current_user.id)
    return ApiResponse(data=ProductionOutputResponse.model_validate(output), message="Production output logged")
