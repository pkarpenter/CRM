"""
CRM Platform — Application Constants

Centralized constants used across modules.
"""


# ─── Task Statuses ────────────────────────────────────────────────────────────
class TaskStatus:
    NOT_STARTED = "NOT_STARTED"
    ASSIGNED = "ASSIGNED"
    IN_PROGRESS = "IN_PROGRESS"
    ON_HOLD = "ON_HOLD"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


# ─── Task Types ───────────────────────────────────────────────────────────────
class TaskType:
    DESIGN = "DESIGN"
    BOM = "BOM"
    STORE_CHECK = "STORE_CHECK"
    PURCHASE = "PURCHASE"
    PLANNING = "PLANNING"
    PRODUCTION = "PRODUCTION"
    QC = "QC"
    DISPATCH = "DISPATCH"


# ─── Sales Order Statuses ────────────────────────────────────────────────────
class SalesOrderStatus:
    DRAFT = "DRAFT"
    CONFIRMED = "CONFIRMED"
    IN_DESIGN = "IN_DESIGN"
    DESIGN_APPROVED = "DESIGN_APPROVED"
    BOM_CREATED = "BOM_CREATED"
    STORE_CHECK = "STORE_CHECK"
    PURCHASE_PENDING = "PURCHASE_PENDING"
    MATERIAL_READY = "MATERIAL_READY"
    IN_PLANNING = "IN_PLANNING"
    IN_PRODUCTION = "IN_PRODUCTION"
    IN_QC = "IN_QC"
    QC_APPROVED = "QC_APPROVED"
    READY_FOR_DISPATCH = "READY_FOR_DISPATCH"
    DISPATCHED = "DISPATCHED"
    DELIVERED = "DELIVERED"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


# Alias for backward compatibility
OrderStatus = SalesOrderStatus


# ─── Design Statuses ─────────────────────────────────────────────────────────
class DesignStatus:
    PENDING = "PENDING"
    UNDER_PREPARATION = "UNDER_PREPARATION"
    SUBMITTED_FOR_APPROVAL = "SUBMITTED_FOR_APPROVAL"
    APPROVED = "APPROVED"
    REVISION_REQUIRED = "REVISION_REQUIRED"


# ─── Purchase Statuses ───────────────────────────────────────────────────────
class PurchaseStatus:
    PURCHASE_REQUIRED = "PURCHASE_REQUIRED"
    RFQ_SENT = "RFQ_SENT"
    QUOTATION_RECEIVED = "QUOTATION_RECEIVED"
    PO_PENDING = "PO_PENDING"
    PO_RELEASED = "PO_RELEASED"
    IN_TRANSIT = "IN_TRANSIT"
    RECEIVED = "RECEIVED"
    QC_PENDING = "QC_PENDING"
    ACCEPTED = "ACCEPTED"
    REJECTED = "REJECTED"


# ─── Production Stage Defaults ───────────────────────────────────────────────
class ProductionStageDefault:
    CUTTING = "CUTTING"
    FABRICATION = "FABRICATION"
    WELDING = "WELDING"
    GRINDING = "GRINDING"
    PAINTING = "PAINTING"
    ASSEMBLY = "ASSEMBLY"


# ─── QC Results ───────────────────────────────────────────────────────────────
class QCResult:
    APPROVED = "APPROVED"
    REWORK = "REWORK"
    REJECTED = "REJECTED"


# ─── Dispatch Statuses ───────────────────────────────────────────────────────
class DispatchStatus:
    READY = "READY"
    PACKING = "PACKING"
    DISPATCH_PENDING = "DISPATCH_PENDING"
    DISPATCHED = "DISPATCHED"
    DELIVERED = "DELIVERED"


# ─── Inventory Ledger Types ──────────────────────────────────────────────────
class LedgerType:
    INWARD = "INWARD"
    RESERVE = "RESERVE"
    UNRESERVE = "UNRESERVE"
    ISSUE = "ISSUE"
    ADJUSTMENT = "ADJUSTMENT"


# ─── Material Availability ───────────────────────────────────────────────────
class MaterialAvailability:
    AVAILABLE = "AVAILABLE"
    PARTIALLY_AVAILABLE = "PARTIALLY_AVAILABLE"
    NOT_AVAILABLE = "NOT_AVAILABLE"


# ─── Notification Channels ───────────────────────────────────────────────────
class NotificationChannel:
    IN_APP = "IN_APP"
    EMAIL = "EMAIL"
    WHATSAPP = "WHATSAPP"


# ─── Priority Levels ─────────────────────────────────────────────────────────
class Priority:
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    URGENT = "URGENT"
    CRITICAL = "CRITICAL"


# ─── Traffic Light Colors ────────────────────────────────────────────────────
class TrafficLight:
    GREEN = "GREEN"      # Completed / On time
    YELLOW = "YELLOW"    # Due soon
    RED = "RED"          # Overdue
    WHITE = "WHITE"      # Not started
    BLUE = "BLUE"        # On hold


# ─── File Upload Limits ──────────────────────────────────────────────────────
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_DOCUMENT_TYPES = {"application/pdf"}
ALLOWED_OFFICE_TYPES = {
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",  # .xlsx
    "application/vnd.ms-excel",  # .xls
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",  # .docx
}
ALLOWED_VIDEO_TYPES = {"video/mp4", "video/webm"}
ALL_ALLOWED_TYPES = ALLOWED_IMAGE_TYPES | ALLOWED_DOCUMENT_TYPES | ALLOWED_OFFICE_TYPES | ALLOWED_VIDEO_TYPES

BLOCKED_EXTENSIONS = {
    ".exe", ".bat", ".cmd", ".sh", ".ps1", ".msi", ".dll", ".com",
    ".vbs", ".js", ".jar", ".py", ".rb", ".php",
}

# ─── Department Settings Defaults ────────────────────────────────────────────
DEFAULT_DEPARTMENT_ALLOWED_DAYS = {
    "Design": 2,
    "BOM": 1,
    "Store": 1,
    "Purchase": 7,
    "Planning": 1,
    "Production": 5,
    "QC": 1,
    "Dispatch": 2,
}
