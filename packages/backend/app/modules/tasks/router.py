"""
Tasks Module — API Router
"""

from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiListResponse, ApiResponse
from app.core.database import get_db
from app.core.permissions import Permissions
from app.modules.auth.dependencies import require_permission
from app.modules.auth.models import User
from app.modules.tasks.schemas import (
    HoldResponse,
    TaskAssignRequest,
    TaskCompleteRequest,
    TaskCreate,
    TaskDetailResponse,
    TaskHoldRequest,
    TaskResponse,
    TaskResumeRequest,
    TaskStatusUpdateRequest,
    TaskUpdate,
)
from app.modules.tasks.service import TaskService

router = APIRouter(prefix="/tasks", tags=["Tasks"])


@router.get("", response_model=ApiListResponse[TaskResponse])
async def list_tasks(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sales_order_id: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.TASKS_VIEW)),
):
    service = TaskService(db)
    items, total = await service.list_tasks(
        page=page,
        page_size=page_size,
        sales_order_id=sales_order_id,
        department_id=department_id,
        assigned_to=assigned_to,
        status=status,
        task_type=task_type,
        priority=priority,
        search=search,
    )
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[TaskResponse.model_validate(t) for t in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("", response_model=ApiResponse[TaskResponse], status_code=status.HTTP_201_CREATED)
async def create_task(
    data: TaskCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.TASKS_CREATE)),
):
    service = TaskService(db)
    task = await service.create_task(data, created_by=current_user.id)
    return ApiResponse(data=TaskResponse.model_validate(task), message="Task created")


@router.get("/{task_id}", response_model=ApiResponse[TaskDetailResponse])
async def get_task(
    task_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.TASKS_VIEW)),
):
    service = TaskService(db)
    task = await service.get_task(task_id, load_holds=True)
    holds = await service.get_task_holds(task_id)
    resp = TaskDetailResponse.model_validate(task)
    resp.holds = [HoldResponse.model_validate(h) for h in holds]
    return ApiResponse(data=resp)


@router.put("/{task_id}", response_model=ApiResponse[TaskResponse])
async def update_task(
    task_id: str,
    data: TaskUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.TASKS_EDIT)),
):
    service = TaskService(db)
    task = await service.update_task(task_id, data, updated_by=current_user.id)
    return ApiResponse(data=TaskResponse.model_validate(task), message="Task updated")


@router.post("/{task_id}/assign", response_model=ApiResponse[TaskResponse])
async def assign_task(
    task_id: str,
    data: TaskAssignRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.TASKS_ASSIGN)),
):
    service = TaskService(db)
    task = await service.assign_task(task_id, data, assigned_by=current_user.id)
    return ApiResponse(data=TaskResponse.model_validate(task), message="Task assigned")


@router.post("/{task_id}/start", response_model=ApiResponse[TaskResponse])
async def start_task(
    task_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.TASKS_STATUS_CHANGE)),
):
    service = TaskService(db)
    task = await service.start_task(task_id, user_id=current_user.id)
    return ApiResponse(data=TaskResponse.model_validate(task), message="Task started")


@router.post("/{task_id}/complete", response_model=ApiResponse[TaskResponse])
async def complete_task(
    task_id: str,
    data: Optional[TaskCompleteRequest] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.TASKS_STATUS_CHANGE)),
):
    service = TaskService(db)
    result_val = data.result if data else None
    remarks = data.remarks if data else None
    task = await service.complete_task(task_id, result_val, remarks, user_id=current_user.id)
    return ApiResponse(data=TaskResponse.model_validate(task), message="Task completed")


@router.post("/{task_id}/hold", response_model=ApiResponse[HoldResponse])
async def hold_task(
    task_id: str,
    data: TaskHoldRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.TASKS_HOLD_RESUME)),
):
    service = TaskService(db)
    hold = await service.hold_task(task_id, data, user_id=current_user.id)
    return ApiResponse(data=HoldResponse.model_validate(hold), message="Task placed on hold")


@router.post("/{task_id}/resume", response_model=ApiResponse[TaskResponse])
async def resume_task(
    task_id: str,
    data: TaskResumeRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.TASKS_HOLD_RESUME)),
):
    service = TaskService(db)
    task = await service.resume_task(task_id, data, user_id=current_user.id)
    return ApiResponse(data=TaskResponse.model_validate(task), message="Task resumed")
