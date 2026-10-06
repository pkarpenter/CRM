"""
Notifications Module — API Router
"""

from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiListResponse, ApiResponse, MessageResponse
from app.core.database import get_db
from app.modules.auth.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.notifications.schemas import (
    NotificationPreferenceResponse,
    NotificationPreferenceUpdate,
    NotificationResponse,
    UnreadCountResponse,
)
from app.modules.notifications.service import NotificationService

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("", response_model=ApiListResponse[NotificationResponse])
async def list_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = NotificationService(db)
    items, total = await service.list_notifications(current_user.id, is_read, page, page_size)
    total_pages = (total + page_size - 1) // page_size if page_size else 1
    return ApiListResponse(
        data=[NotificationResponse.model_validate(n) for n in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/unread-count", response_model=ApiResponse[UnreadCountResponse])
async def get_unread_count(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = NotificationService(db)
    count = await service.get_unread_count(current_user.id)
    return ApiResponse(data=UnreadCountResponse(unread_count=count))


@router.put("/{notif_id}/read", response_model=ApiResponse[NotificationResponse])
async def mark_as_read(
    notif_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = NotificationService(db)
    notif = await service.mark_as_read(notif_id, current_user.id)
    return ApiResponse(data=NotificationResponse.model_validate(notif), message="Marked as read")


@router.post("/read-all", response_model=ApiResponse[MessageResponse])
async def mark_all_as_read(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = NotificationService(db)
    await service.mark_all_as_read(current_user.id)
    return ApiResponse(data=MessageResponse(message="All notifications marked as read"))


@router.get("/preferences", response_model=ApiResponse[list[NotificationPreferenceResponse]])
async def get_preferences(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = NotificationService(db)
    prefs = await service.get_preferences(current_user.id)
    return ApiResponse(data=[NotificationPreferenceResponse.model_validate(p) for p in prefs])


@router.post("/preferences", response_model=ApiResponse[NotificationPreferenceResponse])
async def update_preference(
    data: NotificationPreferenceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = NotificationService(db)
    pref = await service.update_preference(current_user.id, data)
    return ApiResponse(data=NotificationPreferenceResponse.model_validate(pref), message="Preference saved")
