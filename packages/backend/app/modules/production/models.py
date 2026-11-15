git checkout -b feature/production-module"""
Production Module — Database Models

Production jobs, stages, stage logs, and outputs.
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text, Index, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, SoftDeleteMixin, AuditMixin
from app.modules.sales_orders.models import SalesOrder
from app.modules.auth.models import User


class ProductionPlan(Base, SoftDeleteMixin, AuditMixin):
    """Production plan linking sales order to production schedule."""
    __tablename__ = "production_plans"

    sales_order_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("sales_orders.id"), nullable=False, index=True, unique=True,
    )
    task_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("tasks.id"), nullable=True,
    )
    status: Mapped[str] = mapped_column(String(50), default="DRAFT", nullable=False, index=True)

    # Dates — original never overwritten
    original_delivery_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revised_delivery_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    planned_start_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    planned_end_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    actual_start_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    actual_end_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    department: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    assigned_to: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id"), nullable=True,
    )
    quantity: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    sales_order: Mapped[Optional["SalesOrder"]] = relationship("SalesOrder", foreign_keys=[sales_order_id], lazy="selectin")
    assigned_user: Mapped[Optional["User"]] = relationship("User", foreign_keys=[assigned_to], lazy="selectin")

    @property
    def effective_delivery_date(self) -> datetime:
        return self.revised_delivery_date or self.original_delivery_date


class ProductionJob(Base, SoftDeleteMixin, AuditMixin):
    """Production job — actual manufacturing execution."""
    __tablename__ = "production_jobs"
    __table_args__ = (    )

    job_number: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    sales_order_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("sales_orders.id"), nullable=False, index=True,
    )
    production_plan_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("production_plans.id"), nullable=True,
    )
    task_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("tasks.id"), nullable=True,
    )
    status: Mapped[str] = mapped_column(String(50), default="NOT_STARTED", nullable=False, index=True)
    current_stage: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    quantity: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    completed_quantity: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    rework_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    stages: Mapped[list["ProductionStage"]] = relationship("ProductionStage", back_populates="job", lazy="selectin")


class ProductionStage(Base, AuditMixin):
    """Production stage instance within a job."""
    __tablename__ = "production_stages"
    __table_args__ = (    )

    job_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("production_jobs.id", ondelete="CASCADE"), nullable=False,
    )
    stage_master_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("production_stage_masters.id"), nullable=True,
    )
    stage_name: Mapped[str] = mapped_column(String(100), nullable=False)
    sequence: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="NOT_STARTED", nullable=False)
    assigned_to: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id"), nullable=True,
    )
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    quantity_in: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    quantity_out: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    hold_hours_total: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    job: Mapped["ProductionJob"] = relationship("ProductionJob", back_populates="stages")
    logs: Mapped[list["ProductionStageLog"]] = relationship("ProductionStageLog", back_populates="stage", lazy="noload")


class ProductionStageLog(Base):
    """Immutable log of production stage events."""
    __tablename__ = "production_stage_logs"

    stage_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("production_stages.id", ondelete="CASCADE"), nullable=False, index=True,
    )
    action: Mapped[str] = mapped_column(String(20), nullable=False)  # START, HOLD, RESUME, COMPLETE
    performed_by: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id"), nullable=False,
    )
    performed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    stage: Mapped["ProductionStage"] = relationship("ProductionStage", back_populates="logs")


class ProductionOutput(Base, AuditMixin):
    """Production output record."""
    __tablename__ = "production_outputs"

    job_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("production_jobs.id", ondelete="CASCADE"), nullable=False, index=True,
    )
    stage_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("production_stages.id"), nullable=True,
    )
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    is_good: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
