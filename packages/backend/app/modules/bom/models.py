"""
BOM Module — Database Models

Bill of Materials headers and items.
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, SoftDeleteMixin, AuditMixin


class BOMHeader(Base, SoftDeleteMixin, AuditMixin):
    """Bill of Materials header — one per sales order."""
    __tablename__ = "bom_headers"

    sales_order_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("sales_orders.id"), nullable=False, index=True, unique=True,
    )
    drawing_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("drawings.id"), nullable=True, index=True,
    )
    task_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("tasks.id"), nullable=True,
    )
    bom_number: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(50), default="Pending", nullable=False, index=True)
    version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_validated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_by: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    approved_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    approved_by: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)

    items: Mapped[list["BOMItem"]] = relationship("BOMItem", back_populates="bom_header", cascade="all, delete-orphan", lazy="selectin")
    sales_order: Mapped["SalesOrder"] = relationship("SalesOrder", lazy="selectin")
    drawing: Mapped[Optional["Drawing"]] = relationship("Drawing", lazy="selectin")
    task: Mapped[Optional["Task"]] = relationship("Task", foreign_keys=[task_id], lazy="selectin")


class BOMItem(Base, SoftDeleteMixin):
    """BOM line item — links materials with required quantities."""
    __tablename__ = "bom_items"
    __table_args__ = (
        Index("ix_bom_items_header", "bom_header_id"),
        Index("ix_bom_items_material", "material_id"),
    )

    bom_header_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("bom_headers.id", ondelete="CASCADE"), nullable=False,
    )
    item_number: Mapped[int] = mapped_column(Integer, nullable=False)
    material_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("materials.id"), nullable=False,
    )
    part_number: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, index=True)
    component_description: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    description: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    grade: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    size: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    required_quantity: Mapped[float] = mapped_column(Float, nullable=False)
    unit: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)

    # Calculated by backend from inventory ledger
    available_stock: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    reserved_stock: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    shortage: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    availability_status: Mapped[str] = mapped_column(String(30), default="NOT_AVAILABLE", nullable=False)
    status: Mapped[Optional[str]] = mapped_column(String(30), default="Pending", nullable=True)

    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    bom_header: Mapped["BOMHeader"] = relationship("BOMHeader", back_populates="items")
    material: Mapped["Material"] = relationship("Material", lazy="selectin")
