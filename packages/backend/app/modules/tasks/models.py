"""
Tasks Module — Generic Task Engine Models
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import (
    Boolean, DateTime, Float, ForeignKey, Integer, String, Text, Index,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, SoftDeleteMixin, AuditMixin


class Task(Base, SoftDeleteMixin, AuditMixin):
    """
    Generic task — single table for all department tasks.
    This is the core of the task engine.
    """
    __tablename__ = "tasks"
    __table_args__ = (
        Index("ix_tasks_composite", "status", "task_type", "assigned_to"),
        Index("ix_tasks_so_type_status", "sales_order_id", "task_type", "status"),
    )

    sales_order_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("sales_orders.id"), nullable=False, index=True,
    )
    department_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("departments.id"), nullable=True, index=True,
    )

    task_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    stage: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="NOT_STARTED", nullable=False, index=True)
    priority: Mapped[str] = mapped_column(String(20), default="MEDIUM", nullable=False)

    # Assignment
    assigned_to: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id"), nullable=True, index=True,
    )
    assigned_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Timing
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    target_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True, index=True)
    allowed_days: Mapped[int] = mapped_column(Integer, default=2, nullable=False)

    # Hold tracking
    hold_days_total: Mapped[float] = mapped_column(Float, default=0, nullable=False)

    # Calculated
    delay_days: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # Details
    title: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    result: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    # Relationships
    sales_order: Mapped["SalesOrder"] = relationship("SalesOrder", lazy="selectin")
    assigned_user: Mapped[Optional["User"]] = relationship("User", foreign_keys=[assigned_to], lazy="selectin")
    department: Mapped[Optional["Department"]] = relationship("Department", lazy="selectin")
    holds: Mapped[list["Hold"]] = relationship("Hold", back_populates="task", lazy="noload")


class Hold(Base, AuditMixin):
    """
    Hold record for a task.
    Tracks individual hold periods with reasons and durations.
    """
    __tablename__ = "holds"

    task_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False, index=True,
    )
    hold_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    hold_by: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    expected_resume_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    resume_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    resume_by: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    hold_duration_hours: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    task: Mapped["Task"] = relationship("Task", back_populates="holds")
