"""
Workflow Events — Database Model

Immutable record of every workflow state transition.
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, String, Text, Index
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class WorkflowEvent(Base):
    """Immutable record of a workflow state change."""
    __tablename__ = "workflow_events"
    __table_args__ = (
        Index("ix_workflow_events_entity", "entity_type", "entity_id"),
        Index("ix_workflow_events_timestamp", "performed_at"),
    )

    entity_type: Mapped[str] = mapped_column(String(50), nullable=False)
    entity_id: Mapped[str] = mapped_column(String(36), nullable=False)
    from_status: Mapped[str] = mapped_column(String(50), nullable=False)
    to_status: Mapped[str] = mapped_column(String(50), nullable=False)
    performed_by: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id"), nullable=False,
    )
    performed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
