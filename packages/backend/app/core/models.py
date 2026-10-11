"""
CRM Platform — Models Registry

Importing this module ensures all SQLAlchemy models are registered
with Base.metadata and relationship string references resolve cleanly.
"""

from app.modules.attachments.models import Attachment
from app.modules.audit_logs.models import AuditLog
from app.modules.auth.models import (
    Department,
    PermissionModel,
    RefreshToken,
    Role,
    RolePermission,
    User,
    UserRole,
)
from app.modules.bom.models import BOMHeader, BOMItem
from app.modules.customers.models import Customer
from app.modules.design.models import DesignDocument, DesignTask, Drawing, DrawingApproval, DrawingRevision
from app.modules.dispatch.models import Dispatch, DispatchDocument
from app.modules.inventory.models import (
    MaterialIssue,
    MaterialReceipt,
    MaterialReservation,
    StockLedger,
    StoreCheck,
    StoreCheckItem,
)
from app.modules.masters.models import (
    Material,
    MaterialCategory,
    ProductionStageMaster,
    StorageLocation,
    Supplier,
    Unit,
    Warehouse,
)
from app.modules.notifications.models import (
    Notification,
    NotificationPreference,
    NotificationTemplate,
)
from app.modules.production.models import (
    ProductionJob,
    ProductionOutput,
    ProductionPlan,
    ProductionStage,
    ProductionStageLog,
)
from app.modules.purchase.models import (
    PurchaseOrder,
    PurchaseOrderItem,
    PurchaseOrderStatusHistory,
    PurchaseRequirement,
    PurchaseRequirementItem,
    PurchaseRequirementStatusHistory,
    SupplierQuotation,
)
from app.modules.sales_orders.models import SalesOrder, SalesOrderItem
from app.modules.tasks.models import Hold, Task
from app.workflow.events import WorkflowEvent

__all__ = [
    "Attachment",
    "AuditLog",
    "Department",
    "PermissionModel",
    "RefreshToken",
    "Role",
    "RolePermission",
    "User",
    "UserRole",
    "BOMHeader",
    "BOMItem",
    "Customer",
    "DesignDocument",
    "DesignTask",
    "Drawing",
    "DrawingApproval",
    "DrawingRevision",
    "Dispatch",
    "DispatchDocument",
    "MaterialIssue",
    "MaterialReceipt",
    "MaterialReservation",
    "StockLedger",
    "StoreCheck",
    "StoreCheckItem",
    "Material",
    "MaterialCategory",
    "ProductionStageMaster",
    "StorageLocation",
    "Supplier",
    "Unit",
    "Warehouse",
    "Notification",
    "NotificationPreference",
    "NotificationTemplate",
    "ProductionJob",
    "ProductionOutput",
    "ProductionPlan",
    "ProductionStage",
    "ProductionStageLog",
    "PurchaseOrder",
    "PurchaseOrderItem",
    "PurchaseOrderStatusHistory",
    "PurchaseRequirement",
    "PurchaseRequirementItem",
    "PurchaseRequirementStatusHistory",
    "SupplierQuotation",
    "SalesOrder",
    "SalesOrderItem",
    "Hold",
    "Task",
    "WorkflowEvent",
]
