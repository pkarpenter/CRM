"""
Customers Module — API Router
"""

from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiListResponse, ApiResponse, MessageResponse
from app.core.database import get_db
from app.core.permissions import Permissions
from app.modules.auth.dependencies import get_current_user, require_permission
from app.modules.auth.models import User
from app.modules.customers.schemas import CustomerCreate, CustomerResponse, CustomerUpdate
from app.modules.customers.service import CustomerService

router = APIRouter(prefix="/customers", tags=["Customers"])


@router.get("", response_model=ApiListResponse[CustomerResponse])
async def list_customers(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: Optional[str] = Query(default=None),
    city: Optional[str] = Query(default=None),
    state: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.SALES_ORDER_VIEW)),
):
    service = CustomerService(db)
    items, total = await service.list_customers(
        page=page,
        page_size=page_size,
        search=search,
        city=city,
        state=state,
        is_active=is_active,
    )
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[CustomerResponse.model_validate(c) for c in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("", response_model=ApiResponse[CustomerResponse], status_code=status.HTTP_201_CREATED)
async def create_customer(
    data: CustomerCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.SALES_ORDER_CREATE)),
):
    service = CustomerService(db)
    customer = await service.create_customer(data, created_by=current_user.id)
    return ApiResponse(data=CustomerResponse.model_validate(customer), message="Customer created successfully")


@router.get("/{customer_id}", response_model=ApiResponse[CustomerResponse])
async def get_customer(
    customer_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.SALES_ORDER_VIEW)),
):
    service = CustomerService(db)
    customer = await service.get_customer(customer_id)
    return ApiResponse(data=CustomerResponse.model_validate(customer))


@router.put("/{customer_id}", response_model=ApiResponse[CustomerResponse])
async def update_customer(
    customer_id: str,
    data: CustomerUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.SALES_ORDER_EDIT)),
):
    service = CustomerService(db)
    customer = await service.update_customer(customer_id, data, updated_by=current_user.id)
    return ApiResponse(data=CustomerResponse.model_validate(customer), message="Customer updated successfully")


@router.delete("/{customer_id}", response_model=ApiResponse[MessageResponse])
async def delete_customer(
    customer_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.SALES_ORDER_DELETE)),
):
    service = CustomerService(db)
    await service.delete_customer(customer_id, deleted_by=current_user.id)
    return ApiResponse(data=MessageResponse(message="Customer deleted successfully"))
