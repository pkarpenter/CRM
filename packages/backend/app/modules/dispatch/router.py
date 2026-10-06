"""
Dispatch Module — API Router
"""

from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiListResponse, ApiResponse
from app.core.database import get_db
from app.core.permissions import Permissions
from app.modules.auth.dependencies import require_permission
from app.modules.auth.models import User
from app.modules.dispatch.schemas import (
    DispatchCreate,
    DispatchDeliveryRequest,
    DispatchDetailResponse,
    DispatchDocumentCreate,
    DispatchDocumentResponse,
    DispatchPackingRequest,
    DispatchResponse,
    DispatchShippingRequest,
)
from app.modules.dispatch.service import DispatchService

router = APIRouter(prefix="/dispatch", tags=["Dispatch"])


@router.post("", response_model=ApiResponse[DispatchResponse], status_code=status.HTTP_201_CREATED)
async def create_dispatch(
    data: DispatchCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.DISPATCH_CREATE)),
):
    service = DispatchService(db)
    dispatch = await service.create_dispatch(data, user_id=current_user.id)
    return ApiResponse(data=DispatchResponse.model_validate(dispatch), message=f"Dispatch {dispatch.dispatch_number} created")


@router.get("", response_model=ApiListResponse[DispatchResponse])
async def list_dispatches(
    sales_order_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.DISPATCH_VIEW)),
):
    service = DispatchService(db)
    items, total = await service.list_dispatches(sales_order_id, status, page, page_size)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[DispatchResponse.model_validate(d) for d in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/{dispatch_id}", response_model=ApiResponse[DispatchDetailResponse])
async def get_dispatch(
    dispatch_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.DISPATCH_VIEW)),
):
    service = DispatchService(db)
    dispatch = await service.get_dispatch(dispatch_id)
    return ApiResponse(data=DispatchDetailResponse.model_validate(dispatch))


@router.post("/{dispatch_id}/pack", response_model=ApiResponse[DispatchResponse])
async def record_packing(
    dispatch_id: str,
    data: DispatchPackingRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.DISPATCH_PACK)),
):
    service = DispatchService(db)
    dispatch = await service.record_packing(dispatch_id, data, user_id=current_user.id)
    return ApiResponse(data=DispatchResponse.model_validate(dispatch), message="Packing confirmed")


@router.post("/{dispatch_id}/ship", response_model=ApiResponse[DispatchResponse])
async def record_shipping(
    dispatch_id: str,
    data: DispatchShippingRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.DISPATCH_SHIP)),
):
    service = DispatchService(db)
    dispatch = await service.record_shipping(dispatch_id, data, user_id=current_user.id)
    return ApiResponse(data=DispatchResponse.model_validate(dispatch), message="Shipment recorded")


@router.post("/{dispatch_id}/deliver", response_model=ApiResponse[DispatchResponse])
async def record_delivery(
    dispatch_id: str,
    data: DispatchDeliveryRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.DISPATCH_DELIVER)),
):
    service = DispatchService(db)
    dispatch = await service.record_delivery(dispatch_id, data, user_id=current_user.id)
    return ApiResponse(data=DispatchResponse.model_validate(dispatch), message="Delivery confirmed and order completed")


@router.post("/{dispatch_id}/documents", response_model=ApiResponse[DispatchDocumentResponse], status_code=status.HTTP_201_CREATED)
async def add_document(
    dispatch_id: str,
    data: DispatchDocumentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.DISPATCH_CREATE_DOC)),
):
    service = DispatchService(db)
    doc = await service.add_document(dispatch_id, data, user_id=current_user.id)
    return ApiResponse(data=DispatchDocumentResponse.model_validate(doc), message="Document attached")
