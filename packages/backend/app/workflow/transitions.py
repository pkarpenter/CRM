"""
Workflow Transitions — State Machine Configuration

Defines all valid state transitions for every entity type.
Each transition specifies required permissions, label, and optional handler.
"""

from dataclasses import dataclass, field
from typing import Any, Callable, Coroutine, Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.auth.models import User


@dataclass
class TransitionDef:
    """Definition of a single workflow transition."""
    label: str
    description: Optional[str] = None
    required_permissions: list[str] = field(default_factory=list)
    handler: Optional[Callable[..., Coroutine[Any, Any, None]]] = None


# ─── Sales Order Transitions ─────────────────────────────────────────────────
# Format: "entity_type:from_status:to_status"

WORKFLOW_TRANSITIONS: dict[str, TransitionDef] = {
    # Sales Order lifecycle
    "sales_order:DRAFT:CONFIRMED": TransitionDef(
        label="Confirm Order",
        description="Confirm the sales order and initiate design",
        required_permissions=["sales_order:create", "sales_order:approve"],
    ),
    "sales_order:CONFIRMED:IN_DESIGN": TransitionDef(
        label="Start Design",
        required_permissions=["design:update"],
    ),
    "sales_order:IN_DESIGN:DESIGN_APPROVED": TransitionDef(
        label="Approve Design",
        required_permissions=["design:approve"],
    ),
    "sales_order:DESIGN_APPROVED:BOM_CREATED": TransitionDef(
        label="Create BOM",
        required_permissions=["bom:create"],
    ),
    "sales_order:BOM_CREATED:STORE_CHECK": TransitionDef(
        label="Store Check",
        required_permissions=["inventory:read"],
    ),
    "sales_order:STORE_CHECK:PURCHASE_PENDING": TransitionDef(
        label="Raise Purchase",
        required_permissions=["purchase:create"],
    ),
    "sales_order:STORE_CHECK:MATERIAL_READY": TransitionDef(
        label="Material Ready",
        required_permissions=["inventory:read"],
    ),
    "sales_order:PURCHASE_PENDING:MATERIAL_READY": TransitionDef(
        label="Material Received",
        required_permissions=["inventory:receive"],
    ),
    "sales_order:MATERIAL_READY:IN_PLANNING": TransitionDef(
        label="Start Planning",
        required_permissions=["planning:create"],
    ),
    "sales_order:IN_PLANNING:IN_PRODUCTION": TransitionDef(
        label="Start Production",
        required_permissions=["production:start"],
    ),
    "sales_order:IN_PRODUCTION:IN_QC": TransitionDef(
        label="Submit to QC",
        required_permissions=["production:complete"],
    ),
    "sales_order:IN_QC:QC_APPROVED": TransitionDef(
        label="QC Approved",
        required_permissions=["qc:approve"],
    ),
    "sales_order:IN_QC:IN_PRODUCTION": TransitionDef(
        label="Rework Required",
        description="Send back to production for rework",
        required_permissions=["qc:rework"],
    ),
    "sales_order:QC_APPROVED:READY_FOR_DISPATCH": TransitionDef(
        label="Ready for Dispatch",
        required_permissions=["dispatch:create"],
    ),
    "sales_order:READY_FOR_DISPATCH:DISPATCHED": TransitionDef(
        label="Dispatch",
        required_permissions=["dispatch:update"],
    ),
    "sales_order:DISPATCHED:DELIVERED": TransitionDef(
        label="Mark Delivered",
        required_permissions=["dispatch:complete"],
    ),
    "sales_order:DELIVERED:COMPLETED": TransitionDef(
        label="Complete Order",
        required_permissions=["sales_order:approve"],
    ),
    "sales_order:DRAFT:CANCELLED": TransitionDef(
        label="Cancel Order",
        required_permissions=["sales_order:delete"],
    ),

    # Design transitions
    "design:PENDING:UNDER_PREPARATION": TransitionDef(
        label="Start Design",
        required_permissions=["design:update"],
    ),
    "design:UNDER_PREPARATION:SUBMITTED_FOR_APPROVAL": TransitionDef(
        label="Submit for Approval",
        required_permissions=["design:update"],
    ),
    "design:SUBMITTED_FOR_APPROVAL:APPROVED": TransitionDef(
        label="Approve Drawing",
        required_permissions=["design:approve"],
    ),
    "design:SUBMITTED_FOR_APPROVAL:REVISION_REQUIRED": TransitionDef(
        label="Request Revision",
        required_permissions=["design:reject"],
    ),
    "design:REVISION_REQUIRED:UNDER_PREPARATION": TransitionDef(
        label="Start Revision",
        required_permissions=["design:update"],
    ),

    # Purchase transitions
    "purchase:PURCHASE_REQUIRED:RFQ_SENT": TransitionDef(
        label="Send RFQ",
        required_permissions=["purchase:update"],
    ),
    "purchase:RFQ_SENT:QUOTATION_RECEIVED": TransitionDef(
        label="Receive Quotation",
        required_permissions=["purchase:update"],
    ),
    "purchase:QUOTATION_RECEIVED:PO_PENDING": TransitionDef(
        label="Prepare PO",
        required_permissions=["purchase:create"],
    ),
    "purchase:PO_PENDING:PO_RELEASED": TransitionDef(
        label="Release PO",
        required_permissions=["purchase:approve"],
    ),
    "purchase:PO_RELEASED:IN_TRANSIT": TransitionDef(
        label="Mark In Transit",
        required_permissions=["purchase:update"],
    ),
    "purchase:IN_TRANSIT:RECEIVED": TransitionDef(
        label="Receive Material",
        required_permissions=["inventory:receive"],
    ),
    "purchase:RECEIVED:QC_PENDING": TransitionDef(
        label="Send to QC",
        required_permissions=["qc:inspect"],
    ),
    "purchase:QC_PENDING:ACCEPTED": TransitionDef(
        label="Accept Material",
        required_permissions=["qc:approve"],
    ),
    "purchase:QC_PENDING:REJECTED": TransitionDef(
        label="Reject Material",
        required_permissions=["qc:reject"],
    ),
    "purchase:REJECTED:PURCHASE_REQUIRED": TransitionDef(
        label="Re-purchase",
        required_permissions=["purchase:create"],
    ),

    # Task generic transitions
    "task:NOT_STARTED:IN_PROGRESS": TransitionDef(
        label="Start",
        required_permissions=["task:update"],
    ),
    "task:IN_PROGRESS:ON_HOLD": TransitionDef(
        label="Hold",
        required_permissions=["task:update"],
    ),
    "task:ON_HOLD:IN_PROGRESS": TransitionDef(
        label="Resume",
        required_permissions=["task:update"],
    ),
    "task:IN_PROGRESS:COMPLETED": TransitionDef(
        label="Complete",
        required_permissions=["task:update"],
    ),
    "task:NOT_STARTED:CANCELLED": TransitionDef(
        label="Cancel",
        required_permissions=["task:update"],
    ),

    # Dispatch transitions
    "dispatch:READY:PACKING": TransitionDef(
        label="Start Packing",
        required_permissions=["dispatch:update"],
    ),
    "dispatch:PACKING:DISPATCH_PENDING": TransitionDef(
        label="Packing Complete",
        required_permissions=["dispatch:update"],
    ),
    "dispatch:DISPATCH_PENDING:DISPATCHED": TransitionDef(
        label="Dispatch",
        required_permissions=["dispatch:update"],
    ),
    "dispatch:DISPATCHED:DELIVERED": TransitionDef(
        label="Mark Delivered",
        required_permissions=["dispatch:complete"],
    ),
}
