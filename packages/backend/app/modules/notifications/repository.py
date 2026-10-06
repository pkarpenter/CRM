"""
Notifications Module — Repository Layer
"""

from typing import Optional
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.notifications.models import (
    Notification,
    NotificationPreference,
    NotificationTemplate,
)


class NotificationRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, notif: Notification) -> Notification:
        self.db.add(notif)
        await self.db.flush()
        return notif

    async def get_by_id(self, notif_id: str) -> Optional[Notification]:
        result = await self.db.execute(select(Notification).where(Notification.id == notif_id))
        return result.scalar_one_or_none()

    async def list_for_user(
        self,
        user_id: str,
        is_read: Optional[bool] = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[Notification], int]:
        query = select(Notification).where(Notification.user_id == user_id)
        if is_read is not None:
            query = query.where(Notification.is_read == is_read)

        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        result = await self.db.execute(
            query.order_by(Notification.created_at.desc()).offset(offset).limit(limit)
        )
        return list(result.scalars().all()), total

    async def get_unread_count(self, user_id: str) -> int:
        result = await self.db.execute(
            select(func.count(Notification.id)).where(
                Notification.user_id == user_id, Notification.is_read.is_(False)
            )
        )
        return result.scalar_one()

    async def mark_all_as_read(self, user_id: str) -> None:
        await self.db.execute(
            update(Notification)
            .where(Notification.user_id == user_id, Notification.is_read.is_(False))
            .values(is_read=True)
        )
        await self.db.flush()

    async def get_preferences(self, user_id: str) -> list[NotificationPreference]:
        result = await self.db.execute(
            select(NotificationPreference).where(NotificationPreference.user_id == user_id)
        )
        return list(result.scalars().all())

    async def upsert_preference(self, pref: NotificationPreference) -> NotificationPreference:
        self.db.add(pref)
        await self.db.flush()
        return pref
