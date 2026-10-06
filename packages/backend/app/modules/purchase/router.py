"""
Purchase Module — API Router
"""

from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiListResponse, ApiResponse
from app.core.database import get_db
from app.core.permissions import Permissions
from app.modules.auth.dependencies import require_permission
from app.modules.auth.models import User
from app.modules.purchase.schemas import (
    POCreate,
    PODetailResponse,
    POResponse,
    POStatusUpdateRequest,
    PRCreate,
    PRResponse,
    SupplierQuotationCreate,
    SupplierQuotationResponse,
)
from app.modules.purchase.service import PurchaseService

router = APIRouter(prefix="/purchase", tags=["Purchase"])


# --- PR Endpoints ---
@router.post("/requirements", response_model=ApiResponse[PRResponse], status_code=status.HTTP_201_CREATED)
async def create_requirement(
    data: PRCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_CREATE_PR)),
):
    service = PurchaseService(db)
    req = await service.create_requirement(data, user_id=current_user.id)
    return ApiResponse(data=PRResponse.model_validate(req), message="Purchase requirement created")


@router.get("/requirements", response_model=ApiListResponse[PRResponse])
async def list_requirements(
    sales_order_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_VIEW)),
):
    service = PurchaseService(db)
    items, total = await service.list_requirements(sales_order_id, page, page_size)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[PRResponse.model_validate(r) for r in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/requirements/{req_id}", response_model=ApiResponse[PRResponse])
async def get_requirement(
    req_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_VIEW)),
):
    service = PurchaseService(db)
    req = await service.get_requirement(req_id)
    return ApiResponse(data=PRResponse.model_validate(req))


# --- PO Endpoints ---
@router.post("/orders", response_model=ApiResponse[PODetailResponse], status_code=status.HTTP_201_CREATED)
async def create_order(
    data: POCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_CREATE_PO)),
):
    service = PurchaseService(db)
    po = await service.create_order(data, user_id=current_user.id)
    return ApiResponse(data=PODetailResponse.model_validate(po), message=f"Purchase order {po.po_number} created")


@router.get("/orders", response_model=ApiListResponse[POResponse])
async def list_orders(
    supplier_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_VIEW)),
):
    service = PurchaseService(db)
    items, total = await service.list_orders(supplier_id, status, page, page_size)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[POResponse.model_validate(p) for p in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/orders/{po_id}", response_model=ApiResponse[PODetailResponse])
async def get_order(
    po_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_VIEW)),
):
    service = PurchaseService(db)
    po = await service.get_order(po_id)
    return ApiResponse(data=PODetailResponse.model_validate(po))


@router.put("/orders/{po_id}/status", response_model=ApiResponse[PODetailResponse])
async def update_order_status(
    po_id: str,
    data: POStatusUpdateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_APPROVE_PO)),
):
    service = PurchaseService(db)
    po = await service.update_order_status(po_id, data, user_id=current_user.id)
    return ApiResponse(data=PODetailResponse.model_validate(po), message=f"Status updated to {data.to_status}")


# --- Quotation Endpoints ---
@router.post("/quotations", response_model=ApiResponse[SupplierQuotationResponse], status_code=status.HTTP_201_CREATED)
async def create_quotation(
    data: SupplierQuotationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_RECORD_QUOTATION)),
):
    service = PurchaseService(db)
    quot = await service.create_quotation(data, user_id=current_user.id)
    return ApiResponse(data=SupplierQuotationResponse.model_validate(quot), message="Quotation recorded")


@router.get("/quotations", response_model=ApiResponse[list[SupplierQuotationResponse]])
async def list_quotations(
    requirement_id: Optional[str] = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_VIEW)),
):
    service = PurchaseService(db)
    items = await service.list_quotations(requirement_id)
    return ApiResponse(data=[SupplierQuotationResponse.model_validate(q) for q in items])
