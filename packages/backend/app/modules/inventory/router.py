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
    StoreCheckResponse,
    StoreCheckItemResponse,
    StoreCheckItemUpdate,
    StoreCheckUpdate,
)
from app.modules.purchase.schemas import PRResponse
from app.modules.inventory.service import InventoryService, StoreCheckService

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
    formatted = []
    for i in items:
        so_num = i.sales_order.order_number if hasattr(i, "sales_order") and i.sales_order else None
        mat_code = i.material.code if hasattr(i, "material") and i.material else None
        mat_name = i.material.name if hasattr(i, "material") and i.material else None
        formatted.append(
            MaterialIssueResponse(
                id=i.id,
                issue_number=i.issue_number,
                sales_order_id=i.sales_order_id,
                sales_order_number=so_num,
                order_number=so_num,
                material_id=i.material_id,
                material_code=mat_code,
                material_name=mat_name,
                warehouse_id=i.warehouse_id,
                reservation_id=i.reservation_id,
                quantity=i.quantity,
                unit=i.unit,
                issued_date=i.issued_date,
                issued_by=i.issued_by,
                issued_to=i.issued_to,
                remarks=i.remarks,
            )
        )
    return ApiListResponse(
        data=formatted,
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


@router.get("/reservations", response_model=ApiListResponse[MaterialReservationResponse])
async def list_reservations(
    sales_order_id: Optional[str] = Query(default=None),
    material_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_VIEW)),
):
    service = InventoryService(db)
    items, total = await service.list_reservations(sales_order_id, material_id, status, page, page_size)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    formatted = []
    for r in items:
        so_num = r.sales_order.order_number if hasattr(r, "sales_order") and r.sales_order else None
        cust_name = None
        if hasattr(r, "sales_order") and r.sales_order:
            cust = getattr(r.sales_order, "customer", None)
            cust_name = getattr(cust, "company_name", None) if cust else getattr(r.sales_order, "client_name", None)
        mat_code = r.material.code if hasattr(r, "material") and r.material else None
        mat_name = r.material.name if hasattr(r, "material") and r.material else None
        unit = getattr(r.material, "unit", None)
        unit_str = getattr(unit, "symbol", "NOS") if unit else "NOS"
        formatted.append(
            MaterialReservationResponse(
                id=r.id,
                material_id=r.material_id,
                material_code=mat_code,
                material_name=mat_name,
                sales_order_id=r.sales_order_id,
                sales_order_number=so_num,
                order_number=so_num,
                customer_name=cust_name,
                bom_item_id=r.bom_item_id,
                warehouse_id=r.warehouse_id,
                reserved_quantity=r.reserved_quantity,
                issued_quantity=r.issued_quantity,
                unit=unit_str,
                status=r.status,
                remarks=r.remarks,
                created_at=r.created_at,
            )
        )
    return ApiListResponse(
        data=formatted,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.delete("/reservations/{reservation_id}", response_model=ApiResponse[MaterialReservationResponse])
async def cancel_reservation(
    reservation_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_RESERVE)),
):
    service = InventoryService(db)
    res = await service.cancel_reservation(reservation_id, user_id=current_user.id)
    return ApiResponse(data=MaterialReservationResponse.model_validate(res), message="Reservation cancelled and unreserved in ledger")


def _format_store_check_response(result) -> StoreCheckResponse:
    so_num = getattr(result.sales_order, "order_number", None) if hasattr(result, "sales_order") and result.sales_order else None
    cust_name = None
    if hasattr(result, "sales_order") and result.sales_order:
        cust = getattr(result.sales_order, "customer", None)
        cust_name = getattr(cust, "company_name", None) if cust else getattr(result.sales_order, "client_name", None)
    bom_num = getattr(result.bom_header, "bom_number", None) if hasattr(result, "bom_header") and result.bom_header else None

    items = [
        StoreCheckItemResponse(
            id=item.id,
            store_check_id=item.store_check_id,
            bom_item_id=item.bom_item_id,
            material_id=item.material_id,
            material_code=item.material.code if item.material else None,
            material_name=item.material.name if item.material else None,
            component_description=item.bom_item.component_description if item.bom_item else None,
            part_number=item.bom_item.part_number if item.bom_item else None,
            size=item.bom_item.size if item.bom_item else None,
            grade=item.bom_item.grade if item.bom_item else None,
            unit=item.bom_item.unit if item.bom_item else "NOS",
            required_quantity=item.required_quantity,
            available_stock=item.available_stock,
            reserved_stock=item.reserved_stock,
            free_stock=item.free_stock,
            shortage_quantity=item.shortage_quantity,
            availability_status=item.availability_status,
            reservation_id=item.reservation_id,
            purchase_requirement_item_id=item.purchase_requirement_item_id,
            remarks=item.remarks,
            sales_order_id=result.sales_order_id,
            sales_order_number=so_num,
            order_number=so_num,
            customer_name=cust_name,
        )
        for item in (result.items or [])
    ]
    return StoreCheckResponse(
        id=result.id,
        bom_header_id=result.bom_header_id,
        bom_number=bom_num,
        sales_order_id=result.sales_order_id,
        sales_order_number=so_num,
        order_number=so_num,
        customer_name=cust_name,
        status=result.status,
        checked_by=result.checked_by,
        checked_at=result.checked_at,
        completed_by=result.completed_by,
        completed_at=result.completed_at,
        remarks=result.remarks,
        items=items,
        created_at=result.created_at,
        updated_at=result.updated_at,
    )


@router.get("/store-checks", response_model=ApiListResponse[StoreCheckResponse])
async def list_store_checks(
    sales_order_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_VIEW)),
):
    service = StoreCheckService(db)
    items, total = await service.list_store_checks(sales_order_id, status, page, page_size)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[_format_store_check_response(sc) for sc in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("/store-check/{bom_id}", response_model=ApiResponse[StoreCheckResponse])
async def run_store_check(
    bom_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_STORE_CHECK)),
):
    service = StoreCheckService(db)
    result = await service.run_store_check(bom_id, user_id=current_user.id)
    return ApiResponse(data=_format_store_check_response(result), message="Store check completed")


@router.get("/store-check/{store_check_id}", response_model=ApiResponse[StoreCheckResponse])
async def get_store_check(
    store_check_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_VIEW)),
):
    service = StoreCheckService(db)
    result = await service._get_store_check(store_check_id)
    return ApiResponse(data=_format_store_check_response(result), message="Store check retrieved")


@router.get("/store-check/bom/{bom_id}", response_model=ApiResponse[Optional[StoreCheckResponse]])
async def get_store_check_by_bom(
    bom_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_VIEW)),
):
    service = StoreCheckService(db)
    result = await service.get_store_check_by_bom(bom_id)
    data = _format_store_check_response(result) if result else None
    return ApiResponse(data=data, message="Store check retrieved" if result else "No store check found")


@router.get("/store-check/order/{sales_order_id}", response_model=ApiResponse[Optional[StoreCheckResponse]])
async def get_store_check_by_order(
    sales_order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_VIEW)),
):
    service = StoreCheckService(db)
    result = await service.get_store_check_by_order(sales_order_id)
    data = _format_store_check_response(result) if result else None
    return ApiResponse(data=data, message="Store check retrieved" if result else "No store check found")


@router.post("/store-check/{store_check_id}/reserve", response_model=ApiResponse[StoreCheckResponse])
async def reserve_materials(
    store_check_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_RESERVE)),
):
    service = StoreCheckService(db)
    result = await service.reserve_available_items(store_check_id, user_id=current_user.id)
    return ApiResponse(data=_format_store_check_response(result), message="Materials reserved")


@router.post("/store-check/{store_check_id}/create-pr", response_model=ApiResponse[list[PRResponse]])
async def create_purchase_requirements(
    store_check_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_CREATE_PR)),
):
    service = StoreCheckService(db)
    result = await service.create_purchase_requirements(store_check_id, user_id=current_user.id)
    return ApiResponse(data=[PRResponse.model_validate(r) for r in result], message="Purchase requirements created")


@router.post("/store-check/{store_check_id}/complete", response_model=ApiResponse[StoreCheckResponse])
async def complete_store_check(
    store_check_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_STORE_CHECK)),
):
    service = StoreCheckService(db)
    result = await service.complete_store_check(store_check_id, user_id=current_user.id)
    return ApiResponse(data=_format_store_check_response(result), message="Store check completed")


@router.put("/store-check/{store_check_id}/items/{item_id}", response_model=ApiResponse[StoreCheckItemResponse])
async def update_store_check_item(
    store_check_id: str,
    item_id: str,
    data: StoreCheckItemUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_STORE_CHECK)),
):
    service = StoreCheckService(db)
    item = await service.update_store_check_item(
        store_check_id=store_check_id,
        item_id=item_id,
        remarks=data.remarks,
        availability_status=data.availability_status,
        user_id=current_user.id,
    )
    res = StoreCheckItemResponse(
        id=item.id,
        store_check_id=item.store_check_id,
        bom_item_id=item.bom_item_id,
        material_id=item.material_id,
        material_code=item.material.code if item.material else None,
        material_name=item.material.name if item.material else None,
        required_quantity=item.required_quantity,
        available_stock=item.available_stock,
        reserved_stock=item.reserved_stock,
        free_stock=item.free_stock,
        shortage_quantity=item.shortage_quantity,
        availability_status=item.availability_status,
        reservation_id=item.reservation_id,
        purchase_requirement_item_id=item.purchase_requirement_item_id,
        remarks=item.remarks,
    )
    return ApiResponse(data=res, message="Store check item updated")


@router.delete("/store-check/{store_check_id}", response_model=ApiResponse[StoreCheckResponse])
async def cancel_store_check(
    store_check_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.INVENTORY_STORE_CHECK)),
):
    service = StoreCheckService(db)
    result = await service.cancel_store_check(store_check_id, user_id=current_user.id)
    return ApiResponse(data=_format_store_check_response(result), message="Store check cancelled")

