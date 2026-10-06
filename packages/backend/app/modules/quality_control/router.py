"""
Quality Control Module — API Router
"""

from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiListResponse, ApiResponse
from app.core.database import get_db
from app.core.permissions import Permissions
from app.modules.auth.dependencies import require_permission
from app.modules.auth.models import User
from app.modules.quality_control.schemas import (
    QCChecklistCreate,
    QCChecklistResponse,
    QCInspectionCreate,
    QCInspectionDetailResponse,
    QCInspectionResponse,
    QCReworkResponse,
)
from app.modules.quality_control.service import QCService

router = APIRouter(prefix="/quality-control", tags=["Quality Control"])


# --- Checklists ---
@router.post("/checklists", response_model=ApiResponse[QCChecklistResponse], status_code=status.HTTP_201_CREATED)
async def create_checklist(
    data: QCChecklistCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.QC_MANAGE_CHECKLIST)),
):
    service = QCService(db)
    checklist = await service.create_checklist(data, user_id=current_user.id)
    return ApiResponse(data=QCChecklistResponse.model_validate(checklist), message="Checklist created")


@router.get("/checklists", response_model=ApiResponse[list[QCChecklistResponse]])
async def list_checklists(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.QC_VIEW)),
):
    service = QCService(db)
    items = await service.list_checklists()
    return ApiResponse(data=[QCChecklistResponse.model_validate(c) for c in items])


# --- Inspections ---
@router.post("/inspections", response_model=ApiResponse[QCInspectionDetailResponse], status_code=status.HTTP_201_CREATED)
async def create_inspection(
    data: QCInspectionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.QC_INSPECT)),
):
    service = QCService(db)
    inspection = await service.create_inspection(data, user_id=current_user.id)
    return ApiResponse(data=QCInspectionDetailResponse.model_validate(inspection), message=f"Inspection logged: {inspection.result}")


@router.get("/inspections", response_model=ApiListResponse[QCInspectionResponse])
async def list_inspections(
    production_job_id: Optional[str] = Query(default=None),
    sales_order_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.QC_VIEW)),
):
    service = QCService(db)
    items, total = await service.list_inspections(production_job_id, sales_order_id, page, page_size)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[QCInspectionResponse.model_validate(i) for i in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/inspections/{insp_id}", response_model=ApiResponse[QCInspectionDetailResponse])
async def get_inspection(
    insp_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.QC_VIEW)),
):
    service = QCService(db)
    inspection = await service.get_inspection(insp_id)
    return ApiResponse(data=QCInspectionDetailResponse.model_validate(inspection))


# --- Reworks ---
@router.get("/reworks", response_model=ApiResponse[list[QCReworkResponse]])
async def list_reworks(
    production_job_id: Optional[str] = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.QC_VIEW)),
):
    service = QCService(db)
    items = await service.list_reworks(production_job_id)
    return ApiResponse(data=[QCReworkResponse.model_validate(r) for r in items])
