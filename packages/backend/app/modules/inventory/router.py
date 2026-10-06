"""
Inventory Module — API Router
"""

from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiListResponse, ApiResponse
from app.core.database import get_db
from app.core.permissions import Permissions
from app.modules.auth.dependencies import require_permission
from app.modules.auth.models import User
from app.modules.inventory.schemas import (
    MaterialIssueCreate,
    MaterialIssueResponse,
    MaterialReceiptCreate,
    MaterialReceiptResponse,
    MaterialReservationCreate,
    MaterialReservationResponse,
    StockLedgerResponse,
    StockSummaryResponse,
)
from app.modules.inventory.service import InventoryService

router = APIRouter(prefix="/inventory", tags=["Inventory"])


@router.get("/stock-summary", response_model=ApiListResponse[StockSummaryResponse])
async def get_stock_summary(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: Optional[str] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_VIEW)),
):
    service = InventoryService(db)
    items, total = await service.get_stock_summary(page, page_size, search, category_id)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/ledger", response_model=ApiListResponse[StockLedgerResponse])
async def list_ledger(
    material_id: Optional[str] = Query(default=None),
    warehouse_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_VIEW)),
):
    service = InventoryService(db)
    items, total = await service.list_ledger(material_id, warehouse_id, page, page_size)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[StockLedgerResponse.model_validate(e) for e in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("/receipts", response_model=ApiResponse[MaterialReceiptResponse], status_code=status.HTTP_201_CREATED)
async def record_receipt(
    data: MaterialReceiptCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_INWARD)),
):
    service = InventoryService(db)
    receipt = await service.record_receipt(data, user_id=current_user.id)
    return ApiResponse(
        data=MaterialReceiptResponse.model_validate(receipt),
        message=f"Material received ({receipt.receipt_number})",
    )


@router.get("/receipts", response_model=ApiListResponse[MaterialReceiptResponse])
async def list_receipts(
    material_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_VIEW)),
):
    service = InventoryService(db)
    items, total = await service.list_receipts(material_id, page, page_size)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[MaterialReceiptResponse.model_validate(r) for r in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("/issues", response_model=ApiResponse[MaterialIssueResponse], status_code=status.HTTP_201_CREATED)
async def record_issue(
    data: MaterialIssueCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_ISSUE)),
):
    service = InventoryService(db)
    issue = await service.record_issue(data, user_id=current_user.id)
    return ApiResponse(
        data=MaterialIssueResponse.model_validate(issue),
        message=f"Material issued ({issue.issue_number})",
    )


@router.get("/issues", response_model=ApiListResponse[MaterialIssueResponse])
async def list_issues(
    sales_order_id: Optional[str] = Query(default=None),
    material_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_VIEW)),
):
    service = InventoryService(db)
    items, total = await service.list_issues(sales_order_id, material_id, page, page_size)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[MaterialIssueResponse.model_validate(i) for i in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("/reservations", response_model=ApiResponse[MaterialReservationResponse], status_code=status.HTTP_201_CREATED)
async def create_reservation(
    data: MaterialReservationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_RESERVE)),
):
    service = InventoryService(db)
    reservation = await service.create_reservation(data, user_id=current_user.id)
    return ApiResponse(
        data=MaterialReservationResponse.model_validate(reservation),
        message="Stock reserved successfully",
    )
