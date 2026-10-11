"""
Design Module — Database Models

Drawings, drawing revisions, design documents, and drawing approvals.
"""

from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, AuditMixin, utcnow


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
    """
    Drawing entity — tracks sales order, drawing status, revisions, dates, and documents.
    """
    __tablename__ = "drawings"

    drawing_number: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    sales_order_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("sales_orders.id", ondelete="SET NULL"), nullable=True, index=True,
    )
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    # Extended Order & Design Metadata
    customer_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    product_description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    quantity: Mapped[Optional[float]] = mapped_column(Float, default=1.0, nullable=True)
    assigned_to: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    design_start_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    target_completion_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    actual_completion_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    current_revision: Mapped[str] = mapped_column(String(50), default="Rev A", nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="Pending", nullable=False)

    sales_order: Mapped[Optional["SalesOrder"]] = relationship("SalesOrder", foreign_keys=[sales_order_id], lazy="selectin")

    revisions: Mapped[list["DrawingRevision"]] = relationship(
        "DrawingRevision", back_populates="drawing", order_by="DrawingRevision.revision_number", cascade="all, delete-orphan", lazy="selectin",
    )

    documents: Mapped[list["DesignDocument"]] = relationship(
        "DesignDocument", back_populates="drawing", order_by="DesignDocument.uploaded_at.desc()", cascade="all, delete-orphan", lazy="selectin",
    )


class DesignDocument(Base, AuditMixin):
    """
    Design Department Uploaded Documents.
    Categorized into:
    - GA Drawing
    - Fabrication Drawing
    - Customer Drawing
    - Technical Documents
    - Revised Drawings
    """
    __tablename__ = "design_documents"

    drawing_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("drawings.id", ondelete="CASCADE"), nullable=False, index=True,
    )
    doc_type: Mapped[str] = mapped_column(String(50), nullable=False)  # GA Drawing, Fabrication Drawing, Customer Drawing, Technical Documents, Revised Drawings
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    file_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    file_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    file_type: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    revision: Mapped[Optional[str]] = mapped_column(String(50), default="Rev A", nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    uploaded_by: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    drawing: Mapped["Drawing"] = relationship("Drawing", back_populates="documents")


class DrawingRevision(Base, AuditMixin):
    """
    Drawing revision — revisions are never overwritten.
    Each revision is a separate record (DWG-001 Rev A, Rev B, etc.)
    """
    __tablename__ = "drawing_revisions"
    __table_args__ = (
        Index("ix_drawing_revisions_drawing_id", "drawing_id"),
        Index("ix_drawing_revisions_drawing_rev", "drawing_id", "revision_number"),
    )

    drawing_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("drawings.id", ondelete="CASCADE"), nullable=False,
    )
    revision_number: Mapped[str] = mapped_column(String(50), nullable=False)  # Rev A, Rev B, etc.
    file_path: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    file_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    file_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    uploaded_by: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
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
    action: Mapped[str] = mapped_column(String(50), nullable=False)  # APPROVED / REVISION_REQUIRED
    comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    approved_by: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    approved_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    revision: Mapped["DrawingRevision"] = relationship("DrawingRevision", back_populates="approvals")


class DrawingRevisionCycle(Base, AuditMixin):
    """
    Time record for each drawing revision cycle (Module 11 integration).
    Tracks time from revision start to approver review decision.
    """
    __tablename__ = "drawing_revision_cycles"

    drawing_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("drawings.id", ondelete="CASCADE"), nullable=False, index=True,
    )
    revision_number: Mapped[str] = mapped_column(String(50), nullable=False)
    cycle_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    start_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    review_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    duration_hours: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    action: Mapped[str] = mapped_column(String(50), nullable=False)  # APPROVED / REVISION_REQUIRED
    comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reviewer_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)

    drawing: Mapped["Drawing"] = relationship("Drawing", lazy="selectin")

