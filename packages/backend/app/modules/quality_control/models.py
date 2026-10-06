"""
Quality Control Module — Database Models
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, SoftDeleteMixin, AuditMixin


class QCChecklistMaster(Base, SoftDeleteMixin):
    """Admin-configurable QC checklist template."""
    __tablename__ = "qc_checklist_masters"

    name: Mapped[str] = mapped_column(String(200), nullable=False, unique=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    items: Mapped[list["QCChecklistItem"]] = relationship(
        "QCChecklistItem", back_populates="checklist", lazy="selectin",
    )


class QCChecklistItem(Base):
    """Individual check item within a checklist."""
    __tablename__ = "qc_checklist_items"

    checklist_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("qc_checklist_masters.id", ondelete="CASCADE"), nullable=False, index=True,
    )
    item_number: Mapped[int] = mapped_column(Integer, nullable=False)
    parameter: Mapped[str] = mapped_column(String(300), nullable=False)
    specification: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    method: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    acceptance_criteria: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    is_critical: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    checklist: Mapped["QCChecklistMaster"] = relationship("QCChecklistMaster", back_populates="items")


class QCInspection(Base, AuditMixin):
    """
    QC inspection record — inspections are never overwritten.
    Each inspection is a separate record linked to a production job.
    """
    __tablename__ = "qc_inspections"
    __table_args__ = (    )

    production_job_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("production_jobs.id"), nullable=False, index=True,
    )
    sales_order_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("sales_orders.id"), nullable=False, index=True,
    )
    task_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("tasks.id"), nullable=True,
    )
    checklist_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("qc_checklist_masters.id"), nullable=True,
    )
    inspection_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)  # 1st, 2nd, 3rd inspection
    inspector_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id"), nullable=False,
    )
    inspected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    result: Mapped[str] = mapped_column(String(20), nullable=False)  # APPROVED, REWORK, REJECTED
    overall_remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    rework_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    inspection_items: Mapped[list["QCInspectionItem"]] = relationship(
        "QCInspectionItem", back_populates="inspection", lazy="selectin",
    )


class QCInspectionItem(Base):
    """Individual parameter check result within an inspection."""
    __tablename__ = "qc_inspection_items"

    inspection_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("qc_inspections.id", ondelete="CASCADE"), nullable=False, index=True,
    )
    checklist_item_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("qc_checklist_items.id"), nullable=True,
    )
    parameter: Mapped[str] = mapped_column(String(300), nullable=False)
    specification: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    observed_value: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    is_pass: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    inspection: Mapped["QCInspection"] = relationship("QCInspection", back_populates="inspection_items")


class QCReworkRecord(Base, AuditMixin):
    """Rework record when QC fails — tracks each rework cycle."""
    __tablename__ = "qc_rework_records"

    inspection_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("qc_inspections.id"), nullable=False, index=True,
    )
    production_job_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("production_jobs.id"), nullable=False, index=True,
    )
    rework_number: Mapped[int] = mapped_column(Integer, nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    rework_instructions: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    assigned_to: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="PENDING", nullable=False)
