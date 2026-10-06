"""
Design Module — API Router
"""

from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiListResponse, ApiResponse
from app.core.database import get_db
from app.core.permissions import Permissions
from app.modules.auth.dependencies import require_permission
from app.modules.auth.models import User
from app.modules.design.schemas import (
    DrawingApprovalRequest,
    DrawingApprovalResponse,
    DrawingCreate,
    DrawingResponse,
    DrawingRevisionCreate,
    DrawingRevisionResponse,
)
from app.modules.design.service import DesignService

router = APIRouter(prefix="/design", tags=["Design"])


@router.get("/drawings", response_model=ApiListResponse[DrawingResponse])
async def list_drawings(
    sales_order_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.DESIGN_VIEW)),
):
    service = DesignService(db)
    items, total = await service.list_drawings(sales_order_id=sales_order_id, page=page, page_size=page_size)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[DrawingResponse.model_validate(d) for d in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("/drawings", response_model=ApiResponse[DrawingResponse], status_code=status.HTTP_201_CREATED)
async def create_drawing(
    data: DrawingCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.DESIGN_CREATE)),
):
    service = DesignService(db)
    drawing = await service.create_drawing(data, user_id=current_user.id)
    return ApiResponse(data=DrawingResponse.model_validate(drawing), message="Drawing created")


@router.get("/drawings/{drawing_id}", response_model=ApiResponse[DrawingResponse])
async def get_drawing(
    drawing_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.DESIGN_VIEW)),
):
    service = DesignService(db)
    drawing = await service.get_drawing(drawing_id)
    return ApiResponse(data=DrawingResponse.model_validate(drawing))


@router.post("/drawings/{drawing_id}/revisions", response_model=ApiResponse[DrawingRevisionResponse], status_code=status.HTTP_201_CREATED)
async def add_revision(
    drawing_id: str,
    data: DrawingRevisionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.DESIGN_CREATE_REVISION)),
):
    service = DesignService(db)
    revision = await service.add_revision(drawing_id, data, user_id=current_user.id)
    return ApiResponse(data=DrawingRevisionResponse.model_validate(revision), message="New revision uploaded")


@router.post("/revisions/{revision_id}/approval", response_model=ApiResponse[DrawingApprovalResponse])
async def approve_revision(
    revision_id: str,
    data: DrawingApprovalRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.DESIGN_APPROVE)),
):
    service = DesignService(db)
    approval = await service.approve_revision(revision_id, data, user_id=current_user.id)
    return ApiResponse(
        data=DrawingApprovalResponse.model_validate(approval),
        message=f"Drawing {data.action.lower()}",
    )
