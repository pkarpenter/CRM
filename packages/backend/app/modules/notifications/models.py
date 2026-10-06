"""
Notifications Module — Database Models
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, String, Text, Index
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Notification(Base):
    """In-app notification for a user."""
    __tablename__ = "notifications"
    __table_args__ = (        Index("ix_notifications_read", "user_id", "is_read"),
        Index("ix_notifications_created", "created_at"),
    )

    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False,
    )
    type: Mapped[str] = mapped_column(String(50), nullable=False)
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    sales_order_id: Mapped[Optional[str]] = mapped_column(
        String(36), nullable=True, index=True,
    )
    entity_type: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    entity_id: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    action_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    read_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)


class NotificationPreference(Base):
    """User notification preferences per channel and event type."""
    __tablename__ = "notification_preferences"

    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True,
    )
    channel: Mapped[str] = mapped_column(String(20), nullable=False)  # IN_APP, EMAIL, WHATSAPP
    event_type: Mapped[str] = mapped_column(String(50), nullable=False)
    enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class NotificationTemplate(Base):
    """Notification message templates."""
    __tablename__ = "notification_templates"

    event_type: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    title_template: Mapped[str] = mapped_column(String(300), nullable=False)
    message_template: Mapped[str] = mapped_column(Text, nullable=False)
    channels: Mapped[str] = mapped_column(String(100), default="IN_APP", nullable=False)  # Comma-separated
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
