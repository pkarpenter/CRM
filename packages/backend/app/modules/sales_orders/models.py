"""
Sales Orders Module — Database Models
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import (
    Boolean, DateTime, Float, ForeignKey, Integer, String, Text, Index,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, SoftDeleteMixin, AuditMixin


class SalesOrder(Base, SoftDeleteMixin, AuditMixin):
    """Sales order — the primary business entity that flows through the entire lifecycle."""
    __tablename__ = "sales_orders"
    __table_args__ = (    )

    order_number: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    sequence_number: Mapped[int] = mapped_column(Integer, nullable=False)
    customer_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("customers.id"), nullable=False, index=True,
    )
    status: Mapped[str] = mapped_column(String(50), default="DRAFT", nullable=False, index=True)
    priority: Mapped[str] = mapped_column(String(20), default="MEDIUM", nullable=False, index=True)

    # Description
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    specifications: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Dates — original_delivery_date is never overwritten
    original_delivery_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False,
    )
    revised_delivery_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True,
    )
    order_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    confirmed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Quantity
    quantity: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    # Financial (optional)
    total_amount: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    currency: Mapped[str] = mapped_column(String(10), default="INR", nullable=False)

    # References
    customer_po_number: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    sales_person: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships
    customer: Mapped["Customer"] = relationship("Customer", back_populates="sales_orders", lazy="selectin")
    items: Mapped[list["SalesOrderItem"]] = relationship("SalesOrderItem", back_populates="sales_order", lazy="selectin")

    @property
    def effective_delivery_date(self) -> datetime:
        return self.revised_delivery_date or self.original_delivery_date

    @property
    def customer_name(self) -> Optional[str]:
        return self.customer.company_name if self.customer else None

    @property
    def customer_contact(self) -> Optional[str]:
        if not self.customer:
            return None
        return self.customer.phone or self.customer.mobile or None


class SalesOrderItem(Base, SoftDeleteMixin):
    """Line item within a sales order."""
    __tablename__ = "sales_order_items"

    sales_order_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("sales_orders.id", ondelete="CASCADE"), nullable=False, index=True,
    )
    item_number: Mapped[int] = mapped_column(Integer, nullable=False)
    description: Mapped[str] = mapped_column(String(500), nullable=False)
    quantity: Mapped[float] = mapped_column(Float, nullable=False)
    unit: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    unit_price: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    total_price: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    specifications: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    sales_order: Mapped["SalesOrder"] = relationship("SalesOrder", back_populates="items")
