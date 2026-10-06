"""
Dispatch Module — Database Models
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, SoftDeleteMixin, AuditMixin


class Dispatch(Base, SoftDeleteMixin, AuditMixin):
    """Dispatch record."""
    __tablename__ = "dispatches"
    __table_args__ = (    )

    dispatch_number: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    sales_order_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("sales_orders.id"), nullable=False, index=True,
    )
    task_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("tasks.id"), nullable=True,
    )
    status: Mapped[str] = mapped_column(String(50), default="READY", nullable=False, index=True)

    # Packing
    packed_by: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    packed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    total_packages: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Dispatch
    dispatched_by: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)
    dispatched_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    transport_mode: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    transporter_name: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    vehicle_number: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    tracking_number: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    # Delivery
    delivered_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    received_by: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    delivery_remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    documents: Mapped[list["DispatchDocument"]] = relationship(
        "DispatchDocument", back_populates="dispatch", lazy="selectin",
    )


class DispatchDocument(Base, AuditMixin):
    """Dispatch documents: invoice, e-way bill, LR, packing list, challan."""
    __tablename__ = "dispatch_documents"

    dispatch_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("dispatches.id", ondelete="CASCADE"), nullable=False, index=True,
    )
    document_type: Mapped[str] = mapped_column(String(50), nullable=False)  # invoice, e_way_bill, lr, packing_list, challan
    document_number: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    file_path: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    file_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    dispatch: Mapped["Dispatch"] = relationship("Dispatch", back_populates="documents")
