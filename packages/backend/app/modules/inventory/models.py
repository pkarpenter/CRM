"""
Inventory Module — Database Models

Ledger-based stock management.
Stock is NEVER a single mutable quantity — it is derived from the ledger.
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, Float, ForeignKey, String, Text, Index, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, SoftDeleteMixin, AuditMixin


class StockLedger(Base, AuditMixin):
    """
    Immutable stock transaction ledger.

    All stock changes are recorded as ledger entries:
    - INWARD:    Material received into warehouse
    - RESERVE:   Material reserved for an order
    - UNRESERVE: Reservation cancelled
    - ISSUE:     Material issued from warehouse
    - ADJUSTMENT: Manual stock adjustment

    Calculations:
    - on_hand     = SUM(INWARD) - SUM(ISSUE)
    - reserved    = SUM(RESERVE) - SUM(UNRESERVE) - SUM(ISSUE from reservation)
    - free_stock  = on_hand - reserved
    """
    __tablename__ = "stock_ledgers"
    __table_args__ = (        Index("ix_stock_ledger_reference", "reference_type", "reference_id"),    )

    material_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("materials.id"), nullable=False, index=True,
    )
    warehouse_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("warehouses.id"), nullable=True,
    )
    location_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("storage_locations.id"), nullable=True,
    )
    transaction_type: Mapped[str] = mapped_column(String(20), nullable=False, index=True)  # INWARD, RESERVE, UNRESERVE, ISSUE, ADJUSTMENT
    quantity: Mapped[float] = mapped_column(Float, nullable=False)
    unit: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    transaction_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, index=True,
    )

    # References to the source (purchase order, BOM, sales order, etc.)
    reference_type: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)  # e.g., "purchase_order", "bom", "sales_order"
    reference_id: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    batch_number: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)


class MaterialReservation(Base, AuditMixin):
    """
    Material reservation tracking.
    Links BOM items to reserved stock.
    """
    __tablename__ = "material_reservations"
    __table_args__ = (    )

    material_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("materials.id"), nullable=False,
    )
    sales_order_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("sales_orders.id"), nullable=False,
    )
    bom_item_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("bom_items.id"), nullable=True,
    )
    warehouse_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("warehouses.id"), nullable=True,
    )
    reserved_quantity: Mapped[float] = mapped_column(Float, nullable=False)
    issued_quantity: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="ACTIVE", nullable=False)  # ACTIVE, FULFILLED, CANCELLED
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    sales_order: Mapped[Optional["SalesOrder"]] = relationship("SalesOrder", lazy="selectin")
    material: Mapped[Optional["Material"]] = relationship("Material", lazy="selectin")


class MaterialReceipt(Base, AuditMixin):
    """Material receipt (inward) record."""
    __tablename__ = "material_receipts"

    receipt_number: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    purchase_order_id: Mapped[Optional[str]] = mapped_column(String(36), nullable=True, index=True)
    supplier_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("suppliers.id"), nullable=True,
    )
    material_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("materials.id"), nullable=False,
    )
    warehouse_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("warehouses.id"), nullable=True,
    )
    quantity: Mapped[float] = mapped_column(Float, nullable=False)
    unit: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    received_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    received_by: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    batch_number: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    invoice_number: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    qc_status: Mapped[str] = mapped_column(String(20), default="PENDING", nullable=False)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)


class MaterialIssue(Base, AuditMixin):
    """Material issue record — material going out to production."""
    __tablename__ = "material_issues"

    issue_number: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    sales_order_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("sales_orders.id"), nullable=False, index=True,
    )
    material_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("materials.id"), nullable=False,
    )
    warehouse_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("warehouses.id"), nullable=True,
    )
    reservation_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("material_reservations.id"), nullable=True,
    )
    quantity: Mapped[float] = mapped_column(Float, nullable=False)
    unit: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    issued_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    issued_by: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    issued_to: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    sales_order: Mapped[Optional["SalesOrder"]] = relationship("SalesOrder", lazy="selectin")
    material: Mapped[Optional["Material"]] = relationship("Material", lazy="selectin")


class StoreCheck(Base, SoftDeleteMixin, AuditMixin):
    """Store availability check for a BOM."""
    __tablename__ = "store_checks"

    bom_header_id: Mapped[str] = mapped_column(String(36), ForeignKey("bom_headers.id"), nullable=False, index=True)
    sales_order_id: Mapped[str] = mapped_column(String(36), ForeignKey("sales_orders.id"), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(50), default="IN_PROGRESS", nullable=False)
    checked_by: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    checked_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_by: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    items: Mapped[list["StoreCheckItem"]] = relationship("StoreCheckItem", back_populates="store_check", cascade="all, delete-orphan", lazy="selectin")
    sales_order: Mapped[Optional["SalesOrder"]] = relationship("SalesOrder", lazy="selectin")
    bom_header: Mapped[Optional["BOMHeader"]] = relationship("BOMHeader", lazy="selectin")


class StoreCheckItem(Base, AuditMixin):
    """Availability check result per BOM item."""
    __tablename__ = "store_check_items"

    store_check_id: Mapped[str] = mapped_column(String(36), ForeignKey("store_checks.id", ondelete="CASCADE"), nullable=False, index=True)
    bom_item_id: Mapped[str] = mapped_column(String(36), ForeignKey("bom_items.id"), nullable=False)
    material_id: Mapped[str] = mapped_column(String(36), ForeignKey("materials.id"), nullable=False)
    required_quantity: Mapped[float] = mapped_column(Float, nullable=False)
    available_stock: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    reserved_stock: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    free_stock: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    shortage_quantity: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    availability_status: Mapped[str] = mapped_column(String(30), nullable=False)
    reservation_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("material_reservations.id"), nullable=True)
    purchase_requirement_item_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("purchase_requirement_items.id"), nullable=True)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    store_check: Mapped["StoreCheck"] = relationship("StoreCheck", back_populates="items")
    bom_item: Mapped["BOMItem"] = relationship("BOMItem", lazy="selectin")
    material: Mapped["Material"] = relationship("Material", lazy="selectin")
    reservation: Mapped[Optional["MaterialReservation"]] = relationship("MaterialReservation", lazy="selectin")
