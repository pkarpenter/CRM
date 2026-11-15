"""
Purchase Module — API Router
"""

from typing import Optional
from fastapi import APIRouter, BackgroundTasks, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiListResponse, ApiResponse
from app.core.database import get_db
from app.core.permissions import Permissions
from app.modules.audit_logs.schemas import AuditLogResponse
from app.modules.auth.dependencies import require_permission
from app.modules.auth.models import User
from app.modules.purchase.schemas import (
    MaterialShortageResponse,
    POCreate,
    PODetailResponse,
    POResponse,
    POStatusHistoryResponse,
    POStatusUpdateRequest,
    POUpdate,
    PRCreate,
    PRItemResponse,
    PRItemStatusUpdate,
    PRItemUpdate,
    PRResponse,
    PRStatusHistoryResponse,
    PRUpdate,
    PurchaseDashboardSummary,
    PurchaseInwardRequest,
    PurchaseRejectionRequest,
    SupplierQuotationCreate,
    SupplierQuotationResponse,
    SupplierQuotationUpdate,
)
from app.modules.purchase.service import PurchaseService

router = APIRouter(prefix="/purchase", tags=["Purchase"])


# --- Dashboard & Material Shortages Endpoints ---
@router.get("/dashboard", response_model=ApiResponse[PurchaseDashboardSummary])
async def get_dashboard_summary(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_VIEW)),
):
    """Retrieve high-level Purchase Department KPI metrics."""
    service = PurchaseService(db)
    summary = await service.get_dashboard_summary()
    return ApiResponse(data=summary)


@router.get("/shortages", response_model=ApiListResponse[MaterialShortageResponse])
async def list_shortages(
    sales_order_id: Optional[str] = Query(default=None),
    supplier_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_VIEW)),
):
    """List all material shortages with delay calculation and full 16-field specification."""
    service = PurchaseService(db)
    items, total = await service.list_shortages_dashboard(sales_order_id, supplier_id, status, search, page, page_size)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


# --- PR Endpoints ---
@router.post("/requirements", response_model=ApiResponse[PRResponse], status_code=status.HTTP_201_CREATED)
async def create_requirement(
    data: PRCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_CREATE_PR)),
):
    """Create a new Purchase Requirement with automatically generated PR number."""
    service = PurchaseService(db)
    req = await service.create_requirement(data, user_id=current_user.id)
    return ApiResponse(data=PRResponse.model_validate(req), message=f"Purchase requirement {req.pr_number} created")


@router.get("/requirements", response_model=ApiListResponse[PRResponse])
async def list_requirements(
    sales_order_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_VIEW)),
):
    """List Purchase Requirements."""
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
    """Get single Purchase Requirement details with items and history."""
    service = PurchaseService(db)
    req = await service.get_requirement(req_id)
    return ApiResponse(data=PRResponse.model_validate(req))


@router.put("/requirements/{req_id}", response_model=ApiResponse[PRResponse])
async def update_requirement(
    req_id: str,
    data: PRUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_UPDATE)),
):
    """Edit Purchase Requirement details."""
    service = PurchaseService(db)
    req = await service.update_requirement(req_id, data, user_id=current_user.id)
    return ApiResponse(data=PRResponse.model_validate(req), message="Purchase requirement updated successfully")


@router.delete("/requirements/{req_id}", response_model=ApiResponse[dict])
async def delete_requirement(
    req_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_DELETE)),
):
    """Delete (cancel) Purchase Requirement."""
    service = PurchaseService(db)
    await service.delete_requirement(req_id, user_id=current_user.id)
    return ApiResponse(data={"id": req_id, "deleted": True}, message="Purchase requirement deleted")


# --- PR Item Specific Endpoints ---
@router.put("/requirements/items/{item_id}", response_model=ApiResponse[PRItemResponse])
async def update_requirement_item(
    item_id: str,
    data: PRItemUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_UPDATE)),
):
    """Edit PR shortage line item details."""
    service = PurchaseService(db)
    item = await service.update_item(item_id, data, user_id=current_user.id)
    return ApiResponse(data=PRItemResponse.model_validate(item), message="Item details updated")


@router.delete("/requirements/items/{item_id}", response_model=ApiResponse[dict])
async def delete_requirement_item(
    item_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_DELETE)),
):
    """Delete a single PR shortage line item."""
    service = PurchaseService(db)
    await service.delete_item(item_id, user_id=current_user.id)
    return ApiResponse(data={"id": item_id, "deleted": True}, message="Item deleted")


@router.put("/requirements/items/{item_id}/status", response_model=ApiResponse[PRItemResponse])
async def update_item_status(
    item_id: str,
    data: PRItemStatusUpdate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_UPDATE)),
):
    """
    Update purchase status for a shortage item across the 10 defined stages:
    - If status is 'PO Released': notifies Store, Planning, and Management.
    - If status is 'Material Received' or 'Accepted': triggers Purchase → Inward → Store.
    - If status is 'Rejected': automatically re-opens requirement for rejected quantity.
    """
    service = PurchaseService(db)
    item = await service.update_item_status(item_id, data, user_id=current_user.id, background_tasks=background_tasks)
    res_data = item if isinstance(item, PRItemResponse) else PRItemResponse.model_validate(item)
    return ApiResponse(data=res_data, message=f"Status updated to '{data.status}'")


@router.post("/requirements/items/{item_id}/reject", response_model=ApiResponse[PRItemResponse])
async def reject_item(
    item_id: str,
    data: PurchaseRejectionRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_UPDATE)),
):
    """
    Mark shortage material as Rejected and re-open requirement for the rejected quantity.
    Business Rule 4: Rejected material re-opens the requirement for the rejected quantity.
    """
    service = PurchaseService(db)
    item = await service.reject_item(item_id, data, user_id=current_user.id, background_tasks=background_tasks)
    res_data = item if isinstance(item, PRItemResponse) else PRItemResponse.model_validate(item)
    return ApiResponse(data=res_data, message="Material rejected; requirement re-opened for rejected quantity")


# --- PO Endpoints ---
@router.post("/orders", response_model=ApiResponse[PODetailResponse], status_code=status.HTTP_201_CREATED)
async def create_order(
    data: POCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_CREATE_PO)),
):
    """Create a new Purchase Order."""
    service = PurchaseService(db)
    po = await service.create_order(data, user_id=current_user.id)
    return ApiResponse(data=PODetailResponse.model_validate(po), message=f"Purchase order {po.po_number} created")


@router.get("/orders", response_model=ApiListResponse[POResponse])
async def list_orders(
    supplier_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sales_order_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_VIEW)),
):
    """List Purchase Orders."""
    service = PurchaseService(db)
    items, total = await service.list_orders(supplier_id, status, sales_order_id, page, page_size)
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
    """Get single Purchase Order details."""
    service = PurchaseService(db)
    po = await service.get_order(po_id)
    return ApiResponse(data=PODetailResponse.model_validate(po))


@router.put("/orders/{po_id}", response_model=ApiResponse[PODetailResponse])
async def update_order(
    po_id: str,
    data: POUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_UPDATE)),
):
    """Edit Purchase Order details."""
    service = PurchaseService(db)
    po = await service.update_order(po_id, data, user_id=current_user.id)
    return ApiResponse(data=PODetailResponse.model_validate(po), message="Purchase order updated")


@router.delete("/orders/{po_id}", response_model=ApiResponse[dict])
async def delete_order(
    po_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_DELETE)),
):
    """Delete Purchase Order."""
    service = PurchaseService(db)
    await service.delete_order(po_id, user_id=current_user.id)
    return ApiResponse(data={"id": po_id, "deleted": True}, message="Purchase order deleted")


@router.put("/orders/{po_id}/status", response_model=ApiResponse[PODetailResponse])
async def update_order_status(
    po_id: str,
    data: POStatusUpdateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_APPROVE_PO)),
):
    """Update Purchase Order status."""
    service = PurchaseService(db)
    po = await service.update_order_status(po_id, data, user_id=current_user.id)
    return ApiResponse(data=PODetailResponse.model_validate(po), message=f"Status updated to {data.to_status}")


@router.post("/orders/{po_id}/release", response_model=ApiResponse[PODetailResponse])
async def release_order(
    po_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_APPROVE_PO)),
):
    """
    Release PO to supplier.
    Business Rule 3: Releasing the PO notifies Store, Production Planning and Management.
    """
    service = PurchaseService(db)
    po = await service.release_order(po_id, user_id=current_user.id)
    return ApiResponse(data=PODetailResponse.model_validate(po), message=f"Purchase order {po.po_number} released. Notified Store, Production Planning, and Management.")


@router.post("/orders/{po_id}/inward", response_model=ApiResponse[PODetailResponse])
async def inward_order(
    po_id: str,
    data: PurchaseInwardRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_UPDATE)),
):
    """
    Execute Purchase → Inward → Store:
    Creates GRN (MaterialReceipt) and StockLedger INWARD entries for all PO items.
    """
    service = PurchaseService(db)
    po = await service.inward_order(po_id, data, user_id=current_user.id)
    return ApiResponse(data=PODetailResponse.model_validate(po), message=f"Material received and inwarded into Store for PO {po.po_number}")


# --- Quotation Endpoints ---
@router.post("/quotations", response_model=ApiResponse[SupplierQuotationResponse], status_code=status.HTTP_201_CREATED)
async def create_quotation(
    data: SupplierQuotationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_RECORD_QUOTATION)),
):
    """Record supplier quotation."""
    service = PurchaseService(db)
    quot = await service.create_quotation(data, user_id=current_user.id)
    return ApiResponse(data=SupplierQuotationResponse.model_validate(quot), message="Quotation recorded")


@router.get("/quotations", response_model=ApiResponse[list[SupplierQuotationResponse]])
async def list_quotations(
    requirement_id: Optional[str] = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_VIEW)),
):
    """List supplier quotations."""
    service = PurchaseService(db)
    items = await service.list_quotations(requirement_id)
    return ApiResponse(data=[SupplierQuotationResponse.model_validate(q) for q in items])


@router.put("/quotations/{quote_id}", response_model=ApiResponse[SupplierQuotationResponse])
async def update_quotation(
    quote_id: str,
    data: SupplierQuotationUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_UPDATE)),
):
    """Edit supplier quotation."""
    service = PurchaseService(db)
    quot = await service.update_quotation(quote_id, data, user_id=current_user.id)
    return ApiResponse(data=SupplierQuotationResponse.model_validate(quot), message="Quotation updated")


@router.delete("/quotations/{quote_id}", response_model=ApiResponse[dict])
async def delete_quotation(
    quote_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_DELETE)),
):
    """Delete supplier quotation."""
    service = PurchaseService(db)
    await service.delete_quotation(quote_id, user_id=current_user.id)
    return ApiResponse(data={"id": quote_id, "deleted": True}, message="Quotation deleted")


# --- Audit & Activity Logs Endpoints ---
@router.get("/audit-logs", response_model=ApiListResponse[AuditLogResponse])
async def list_purchase_audit_logs(
    entity_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.PURCHASE_VIEW)),
):
    """Retrieve full audit logs trail for Purchase Department operations."""
    service = PurchaseService(db)
    items, total = await service.list_audit_logs(entity_id, page, page_size)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[AuditLogResponse.model_validate(a) for a in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
