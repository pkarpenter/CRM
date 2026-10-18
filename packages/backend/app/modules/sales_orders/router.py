"""
Sales Orders Module — API Router
"""

from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiListResponse, ApiResponse
from app.core.database import get_db
from app.core.permissions import Permissions
from app.modules.auth.dependencies import get_current_user, require_permission
from app.modules.auth.models import User
from app.modules.sales_orders.schemas import (
    SalesOrderCreate,
    SalesOrderDetailResponse,
    SalesOrderResponse,
    SalesOrderTransitionRequest,
    SalesOrderUpdate,
)
from app.modules.sales_orders.service import SalesOrderService

router = APIRouter(prefix="/sales-orders", tags=["Sales Orders"])


@router.get("", response_model=ApiListResponse[SalesOrderResponse])
async def list_orders(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    customer_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.SALES_ORDER_VIEW)),
):
    service = SalesOrderService(db)
    items, total = await service.list_orders(
        page=page,
        page_size=page_size,
        customer_id=customer_id,
        status=status,
        priority=priority,
        search=search,
        date_from=date_from,
        date_to=date_to,
    )
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[SalesOrderResponse.model_validate(o) for o in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/next-number", response_model=ApiResponse[dict])
async def get_next_order_number(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.SALES_ORDER_VIEW)),
):
    service = SalesOrderService(db)
    result = await service.get_next_order_number()
    return ApiResponse(data=result, message="Next sales order number generated")


@router.post("", response_model=ApiResponse[SalesOrderDetailResponse], status_code=status.HTTP_201_CREATED)
async def create_order(
    data: SalesOrderCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.SALES_ORDER_CREATE)),
):
    service = SalesOrderService(db)
    order = await service.create_order(data, created_by=current_user.id)
    return ApiResponse(
        data=SalesOrderDetailResponse.model_validate(order),
        message=f"Order {order.order_number} created successfully",
    )


@router.get("/{order_id}", response_model=ApiResponse[SalesOrderDetailResponse])
async def get_order(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.SALES_ORDER_VIEW)),
):
    service = SalesOrderService(db)
    order = await service.get_order(order_id, load_items=True)
    return ApiResponse(data=SalesOrderDetailResponse.model_validate(order))


@router.put("/{order_id}", response_model=ApiResponse[SalesOrderDetailResponse])
async def update_order(
    order_id: str,
    data: SalesOrderUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.SALES_ORDER_EDIT)),
):
    service = SalesOrderService(db)
    order = await service.update_order(order_id, data, updated_by=current_user.id)
    return ApiResponse(data=SalesOrderDetailResponse.model_validate(order), message="Order updated")


@router.post("/{order_id}/transition", response_model=ApiResponse[SalesOrderDetailResponse])
async def transition_order(
    order_id: str,
    data: SalesOrderTransitionRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = SalesOrderService(db)
    order = await service.transition_order(
        order_id=order_id,
        data=data,
        user=current_user,
    )
    return ApiResponse(
        data=SalesOrderDetailResponse.model_validate(order),
        message=f"Order transitioned to {data.to_state}",
    )


@router.delete("/{order_id}", response_model=ApiResponse[bool])
async def delete_order(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.SALES_ORDER_DELETE)),
):
    service = SalesOrderService(db)
    await service.delete_order(order_id, deleted_by=current_user.id)
    return ApiResponse(data=True, message=f"Order {order_id} deleted successfully")
