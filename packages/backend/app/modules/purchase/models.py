"""
Purchase Module — Database Models
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, SoftDeleteMixin, AuditMixin


class PurchaseRequirement(Base, SoftDeleteMixin, AuditMixin):
    """Purchase requirement generated from BOM shortage or manual creation."""
    __tablename__ = "purchase_requirements"

    pr_number: Mapped[Optional[str]] = mapped_column(String(50), unique=True, nullable=True, index=True)
    sequence_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    sales_order_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("sales_orders.id"), nullable=True, index=True,
    )
    is_manual: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    order_type: Mapped[str] = mapped_column(String(50), default="SHORTAGE_BASED", nullable=False)
    bom_header_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("bom_headers.id"), nullable=True,
    )
    store_check_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("store_checks.id"), nullable=True,
    )
    status: Mapped[str] = mapped_column(String(50), default="Purchase Required", nullable=False, index=True)
    required_by_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    items: Mapped[list["PurchaseRequirementItem"]] = relationship(
        "PurchaseRequirementItem", back_populates="requirement", cascade="all, delete-orphan", lazy="selectin",
    )
    sales_order: Mapped[Optional["SalesOrder"]] = relationship("SalesOrder", lazy="selectin")
    status_history: Mapped[list["PurchaseRequirementStatusHistory"]] = relationship(
        "PurchaseRequirementStatusHistory", back_populates="requirement", cascade="all, delete-orphan", lazy="selectin",
    )


class PurchaseRequirementItem(Base):
    """Purchase requirement line item representing material shortage."""
    __tablename__ = "purchase_requirement_items"

    requirement_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("purchase_requirements.id", ondelete="CASCADE"), nullable=False, index=True,
    )
    material_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("materials.id"), nullable=False,
    )
    required_quantity: Mapped[float] = mapped_column(Float, nullable=False)
    available_quantity: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    shortage_quantity: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    unit: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    required_by_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    supplier_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("suppliers.id"), nullable=True,
    )
    purchase_order_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("purchase_orders.id"), nullable=True,
    )
    po_number: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    po_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    expected_inward_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    actual_inward_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="Purchase Required", nullable=False, index=True)
    rejected_quantity: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    reopened_from_item_id: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    requirement: Mapped["PurchaseRequirement"] = relationship("PurchaseRequirement", back_populates="items")
    material: Mapped["Material"] = relationship("Material", lazy="selectin")
    supplier: Mapped[Optional["Supplier"]] = relationship("Supplier", lazy="selectin")
    purchase_order: Mapped[Optional["PurchaseOrder"]] = relationship("PurchaseOrder", lazy="selectin")


class PurchaseRequirementStatusHistory(Base):
    """Every status transition for a purchase requirement / item is recorded."""
    __tablename__ = "purchase_requirement_status_histories"

    requirement_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("purchase_requirements.id", ondelete="CASCADE"), nullable=True, index=True,
    )
    item_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("purchase_requirement_items.id", ondelete="CASCADE"), nullable=True, index=True,
    )
    from_status: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    to_status: Mapped[str] = mapped_column(String(50), nullable=False)
    changed_by: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    changed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    requirement: Mapped[Optional["PurchaseRequirement"]] = relationship("PurchaseRequirement", back_populates="status_history")
    user: Mapped["User"] = relationship("User", lazy="selectin")


class PurchaseOrder(Base, SoftDeleteMixin, AuditMixin):
    """Purchase order to supplier."""
    __tablename__ = "purchase_orders"
    __table_args__ = ()

    po_number: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    sequence_number: Mapped[int] = mapped_column(Integer, nullable=False)
    supplier_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("suppliers.id"), nullable=False, index=True,
    )
    requirement_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("purchase_requirements.id"), nullable=True,
    )
    sales_order_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("sales_orders.id"), nullable=True, index=True,
    )
    status: Mapped[str] = mapped_column(String(50), default="PO_PENDING", nullable=False, index=True)
    order_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    expected_delivery_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    actual_delivery_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    total_amount: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    currency: Mapped[str] = mapped_column(String(10), default="INR", nullable=False)
    payment_terms: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    items: Mapped[list["PurchaseOrderItem"]] = relationship("PurchaseOrderItem", back_populates="purchase_order", cascade="all, delete-orphan", lazy="selectin")
    status_history: Mapped[list["PurchaseOrderStatusHistory"]] = relationship(
        "PurchaseOrderStatusHistory", back_populates="purchase_order", cascade="all, delete-orphan", lazy="selectin",
    )
    supplier: Mapped["Supplier"] = relationship("Supplier", lazy="selectin")
    sales_order: Mapped[Optional["SalesOrder"]] = relationship("SalesOrder", lazy="selectin")
    requirement: Mapped[Optional["PurchaseRequirement"]] = relationship("PurchaseRequirement", lazy="selectin")

    @property
    def sales_order_number(self) -> Optional[str]:
        return self.sales_order.order_number if self.sales_order else None

    @property
    def sales_order_date(self) -> Optional[datetime]:
        return (self.sales_order.order_date or self.sales_order.created_at) if self.sales_order else None

    @property
    def indent_number(self) -> Optional[str]:
        return self.requirement.pr_number if self.requirement else None


class PurchaseOrderItem(Base):
    """Purchase order line item."""
    __tablename__ = "purchase_order_items"

    purchase_order_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("purchase_orders.id", ondelete="CASCADE"), nullable=False, index=True,
    )
    material_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("materials.id"), nullable=False,
    )
    quantity: Mapped[float] = mapped_column(Float, nullable=False)
    unit: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    unit_price: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    total_price: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    received_quantity: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    purchase_order: Mapped["PurchaseOrder"] = relationship("PurchaseOrder", back_populates="items")
    material: Mapped["Material"] = relationship("Material", lazy="selectin")


class PurchaseOrderStatusHistory(Base):
    """Every status transition for a purchase order is recorded."""
    __tablename__ = "purchase_order_status_historys"

    purchase_order_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("purchase_orders.id", ondelete="CASCADE"), nullable=False, index=True,
    )
    from_status: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    to_status: Mapped[str] = mapped_column(String(50), nullable=False)
    changed_by: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    changed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    purchase_order: Mapped["PurchaseOrder"] = relationship("PurchaseOrder", back_populates="status_history")
    user: Mapped["User"] = relationship("User", lazy="selectin")


class SupplierQuotation(Base, AuditMixin):
    """Supplier quotation for RFQ."""
    __tablename__ = "supplier_quotations"

    requirement_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("purchase_requirements.id"), nullable=True,
    )
    supplier_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("suppliers.id"), nullable=False,
    )
    material_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("materials.id"), nullable=False,
    )
    quantity: Mapped[float] = mapped_column(Float, nullable=False)
    unit_price: Mapped[float] = mapped_column(Float, nullable=False)
    total_price: Mapped[float] = mapped_column(Float, nullable=False)
    delivery_days: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    validity_days: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="RECEIVED", nullable=False)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    supplier: Mapped["Supplier"] = relationship("Supplier", lazy="selectin")
    material: Mapped["Material"] = relationship("Material", lazy="selectin")
