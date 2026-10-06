"""
Notifications Module — Service Layer
"""

from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4
import structlog
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.modules.notifications.models import Notification, NotificationPreference
from app.modules.notifications.repository import NotificationRepository
from app.modules.notifications.schemas import NotificationPreferenceUpdate

logger = structlog.get_logger(__name__)


class NotificationService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = NotificationRepository(db)

    async def send_notification(
        self,
        user_id: str,
        title: str,
        message: str,
        notif_type: str = "INFO",
        sales_order_id: Optional[str] = None,
        entity_type: Optional[str] = None,
        entity_id: Optional[str] = None,
        action_url: Optional[str] = None,
    ) -> Notification:
        notif = Notification(
            id=str(uuid4()),
            user_id=user_id,
            type=notif_type,
            title=title,
            message=message,
            sales_order_id=sales_order_id,
            entity_type=entity_type,
            entity_id=entity_id,
            action_url=action_url,
            is_read=False,
        )
        await self.repo.create(notif)
        await self.db.commit()
        return notif

    async def list_notifications(
        self,
        user_id: str,
        is_read: Optional[bool] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[Notification], int]:
        offset = (page - 1) * page_size
        return await self.repo.list_for_user(user_id, is_read, offset, page_size)

    async def get_unread_count(self, user_id: str) -> int:
        return await self.repo.get_unread_count(user_id)

    async def mark_as_read(self, notif_id: str, user_id: str) -> Notification:
        notif = await self.repo.get_by_id(notif_id)
        if not notif or notif.user_id != user_id:
            raise NotFoundError("Notification not found")
        notif.is_read = True
        notif.read_at = datetime.now(timezone.utc)
        await self.db.commit()
        return notif

    async def mark_all_as_read(self, user_id: str) -> None:
        await self.repo.mark_all_as_read(user_id)
        await self.db.commit()

    async def get_preferences(self, user_id: str) -> list[NotificationPreference]:
        return await self.repo.get_preferences(user_id)

    async def update_preference(self, user_id: str, data: NotificationPreferenceUpdate) -> NotificationPreference:
        pref = NotificationPreference(
            id=str(uuid4()),
            user_id=user_id,
            channel=data.channel,
            event_type=data.event_type,
            enabled=data.enabled,
        )
        await self.repo.upsert_preference(pref)
        await self.db.commit()
        return pref

    # Channel Dispatcher Abstractions
    async def dispatch_email(self, to_email: str, subject: str, body: str) -> bool:
        logger.info("email_notification_dispatched", to=to_email, subject=subject)
        # Mock / SMTP abstraction
        return True

    async def dispatch_whatsapp(self, phone: str, message: str) -> bool:
        logger.info("whatsapp_notification_dispatched", phone=phone, message=message[:50])
        # Mock / WhatsApp Gateway abstraction
        return True
