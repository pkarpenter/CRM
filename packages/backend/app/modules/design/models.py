"""
Design Module — Database Models

Drawings, drawing revisions, and drawing approvals.
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, AuditMixin


class DesignTask(Base, AuditMixin):
    """Design task tracking."""
    __tablename__ = "design_tasks"

    sales_order_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("sales_orders.id"), nullable=False, index=True, unique=True,
    )
    task_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("tasks.id"), nullable=True, index=True,
    )
    status: Mapped[str] = mapped_column(String(50), default="PENDING", nullable=False, index=True)
    assigned_to: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id"), nullable=True,
    )
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    sales_order: Mapped["SalesOrder"] = relationship("SalesOrder", lazy="selectin")


class Drawing(Base, AuditMixin):
    """Drawing entity — each drawing can have multiple revisions."""
    __tablename__ = "drawings"

    drawing_number: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    sales_order_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("sales_orders.id"), nullable=False, index=True,
    )
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    current_revision: Mapped[str] = mapped_column(String(10), default="A", nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="PENDING", nullable=False)

    revisions: Mapped[list["DrawingRevision"]] = relationship(
        "DrawingRevision", back_populates="drawing", order_by="DrawingRevision.revision_number", lazy="selectin",
    )


class DrawingRevision(Base, AuditMixin):
    """
    Drawing revision — revisions are never overwritten.
    Each revision is a separate record (DWG-001 Rev A, Rev B, etc.)
    """
    __tablename__ = "drawing_revisions"
    __table_args__ = (    )

    drawing_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("drawings.id", ondelete="CASCADE"), nullable=False,
    )
    revision_number: Mapped[str] = mapped_column(String(10), nullable=False)  # A, B, C...
    file_path: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    file_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    file_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    uploaded_by: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    uploaded_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    drawing: Mapped["Drawing"] = relationship("Drawing", back_populates="revisions")
    approvals: Mapped[list["DrawingApproval"]] = relationship(
        "DrawingApproval", back_populates="revision", lazy="selectin",
    )


class DrawingApproval(Base, AuditMixin):
    """Drawing approval/rejection record — approval comments are preserved."""
    __tablename__ = "drawing_approvals"

    revision_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("drawing_revisions.id", ondelete="CASCADE"), nullable=False, index=True,
    )
    action: Mapped[str] = mapped_column(String(20), nullable=False)  # APPROVED / REVISION_REQUIRED
    comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    approved_by: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    approved_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    revision: Mapped["DrawingRevision"] = relationship("DrawingRevision", back_populates="approvals")
