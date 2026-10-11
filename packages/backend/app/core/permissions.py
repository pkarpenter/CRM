"""
CRM Platform — Permission System

Defines the permission checking infrastructure.
Permissions are checked via FastAPI dependencies.
"""

from enum import Enum
from functools import wraps
from typing import Any, Callable

from fastapi import Depends, HTTPException, status


class Permission(str, Enum):
    """All system permissions. Format: resource:action"""

    # ─── Users ────────────────────────────────────────────────────────────────
    USER_CREATE = "user:create"
    USER_READ = "user:read"
    USER_UPDATE = "user:update"
    USER_DELETE = "user:delete"
    USER_MANAGE = "user:manage"

    # ─── Roles ────────────────────────────────────────────────────────────────
    ROLE_CREATE = "role:create"
    ROLE_READ = "role:read"
    ROLE_UPDATE = "role:update"
    ROLE_DELETE = "role:delete"

    # ─── Customers ────────────────────────────────────────────────────────────
    CUSTOMER_CREATE = "customer:create"
    CUSTOMER_READ = "customer:read"
    CUSTOMER_UPDATE = "customer:update"
    CUSTOMER_DELETE = "customer:delete"

    # ─── Sales Orders ─────────────────────────────────────────────────────────
    SALES_ORDER_CREATE = "sales_order:create"
    SALES_ORDER_READ = "sales_order:read"
    SALES_ORDER_UPDATE = "sales_order:update"
    SALES_ORDER_DELETE = "sales_order:delete"
    SALES_ORDER_APPROVE = "sales_order:approve"

    # ─── Design ───────────────────────────────────────────────────────────────
    DESIGN_CREATE = "design:create"
    DESIGN_READ = "design:read"
    DESIGN_UPDATE = "design:update"
    DESIGN_APPROVE = "design:approve"
    DESIGN_REJECT = "design:reject"

    # ─── BOM ──────────────────────────────────────────────────────────────────
    BOM_CREATE = "bom:create"
    BOM_READ = "bom:read"
    BOM_UPDATE = "bom:update"
    BOM_APPROVE = "bom:approve"

    # ─── Inventory ────────────────────────────────────────────────────────────
    INVENTORY_READ = "inventory:read"
    INVENTORY_ADJUST = "inventory:adjust"
    INVENTORY_RESERVE = "inventory:reserve"
    INVENTORY_ISSUE = "inventory:issue"
    INVENTORY_RECEIVE = "inventory:receive"
    INVENTORY_STORE_CHECK = "inventory:store_check"

    # ─── Purchase ─────────────────────────────────────────────────────────────
    PURCHASE_CREATE = "purchase:create"
    PURCHASE_READ = "purchase:read"
    PURCHASE_UPDATE = "purchase:update"
    PURCHASE_APPROVE = "purchase:approve"

    # ─── Planning ─────────────────────────────────────────────────────────────
    PLANNING_CREATE = "planning:create"
    PLANNING_READ = "planning:read"
    PLANNING_UPDATE = "planning:update"

    # ─── Production ───────────────────────────────────────────────────────────
    PRODUCTION_READ = "production:read"
    PRODUCTION_START = "production:start"
    PRODUCTION_HOLD = "production:hold"
    PRODUCTION_RESUME = "production:resume"
    PRODUCTION_COMPLETE = "production:complete"

    # ─── QC ───────────────────────────────────────────────────────────────────
    QC_READ = "qc:read"
    QC_INSPECT = "qc:inspect"
    QC_APPROVE = "qc:approve"
    QC_REJECT = "qc:reject"
    QC_REWORK = "qc:rework"

    # ─── Dispatch ─────────────────────────────────────────────────────────────
    DISPATCH_READ = "dispatch:read"
    DISPATCH_CREATE = "dispatch:create"
    DISPATCH_UPDATE = "dispatch:update"
    DISPATCH_COMPLETE = "dispatch:complete"

    # ─── Tasks ────────────────────────────────────────────────────────────────
    TASK_CREATE = "task:create"
    TASK_READ = "task:read"
    TASK_UPDATE = "task:update"
    TASK_ASSIGN = "task:assign"

    # ─── Notifications ────────────────────────────────────────────────────────
    NOTIFICATION_READ = "notification:read"
    NOTIFICATION_MANAGE = "notification:manage"

    # ─── Reports ──────────────────────────────────────────────────────────────
    REPORT_VIEW = "report:view"
    REPORT_EXPORT = "report:export"

    # ─── Dashboard ────────────────────────────────────────────────────────────
    DASHBOARD_VIEW = "dashboard:view"
    DASHBOARD_ADMIN = "dashboard:admin"

    # ─── Settings ─────────────────────────────────────────────────────────────
    SETTINGS_READ = "settings:read"
    SETTINGS_UPDATE = "settings:update"
    SETTINGS_ADMIN = "settings:admin"

    # ─── Audit ────────────────────────────────────────────────────────────────
    AUDIT_READ = "audit:read"

    # ─── Masters ──────────────────────────────────────────────────────────────
    MASTER_CREATE = "master:create"
    MASTER_READ = "master:read"
    MASTER_UPDATE = "master:update"
    MASTER_DELETE = "master:delete"


# ─── Default Role → Permission Mapping ────────────────────────────────────────
# Used during seeding. Can be customized via admin UI later.

ROLE_PERMISSIONS: dict[str, list[Permission]] = {
    "super_admin": list(Permission),  # All permissions
    "admin": list(Permission),  # All permissions
    "management": [
        Permission.USER_READ,
        Permission.CUSTOMER_READ, Permission.CUSTOMER_CREATE, Permission.CUSTOMER_UPDATE,
        Permission.SALES_ORDER_READ, Permission.SALES_ORDER_CREATE, Permission.SALES_ORDER_UPDATE,
        Permission.SALES_ORDER_APPROVE,
        Permission.DESIGN_READ, Permission.DESIGN_APPROVE, Permission.DESIGN_REJECT,
        Permission.BOM_READ, Permission.BOM_APPROVE,
        Permission.INVENTORY_READ, Permission.INVENTORY_STORE_CHECK,
        Permission.PURCHASE_READ, Permission.PURCHASE_APPROVE,
        Permission.PLANNING_READ,
        Permission.PRODUCTION_READ,
        Permission.QC_READ,
        Permission.DISPATCH_READ,
        Permission.TASK_READ,
        Permission.NOTIFICATION_READ,
        Permission.REPORT_VIEW, Permission.REPORT_EXPORT,
        Permission.DASHBOARD_VIEW, Permission.DASHBOARD_ADMIN,
        Permission.AUDIT_READ,
        Permission.SETTINGS_READ,
    ],
    "manager": [
        Permission.USER_READ,
        Permission.CUSTOMER_READ, Permission.CUSTOMER_CREATE, Permission.CUSTOMER_UPDATE,
        Permission.SALES_ORDER_READ, Permission.SALES_ORDER_CREATE, Permission.SALES_ORDER_UPDATE,
        Permission.DESIGN_READ,
        Permission.BOM_READ,
        Permission.INVENTORY_READ,
        Permission.PURCHASE_READ,
        Permission.PLANNING_READ,
        Permission.PRODUCTION_READ,
        Permission.QC_READ,
        Permission.DISPATCH_READ,
        Permission.TASK_READ, Permission.TASK_UPDATE,
        Permission.NOTIFICATION_READ,
        Permission.REPORT_VIEW,
        Permission.DASHBOARD_VIEW,
    ],
    "sales": [
        Permission.CUSTOMER_CREATE, Permission.CUSTOMER_READ, Permission.CUSTOMER_UPDATE,
        Permission.SALES_ORDER_CREATE, Permission.SALES_ORDER_READ, Permission.SALES_ORDER_UPDATE,
        Permission.TASK_READ,
        Permission.NOTIFICATION_READ,
        Permission.DASHBOARD_VIEW,
    ],
    "design": [
        Permission.SALES_ORDER_READ,
        Permission.DESIGN_READ, Permission.DESIGN_UPDATE,
        Permission.TASK_READ, Permission.TASK_UPDATE,
        Permission.NOTIFICATION_READ,
        Permission.DASHBOARD_VIEW,
    ],
    "store": [
        Permission.INVENTORY_READ, Permission.INVENTORY_ADJUST,
        Permission.INVENTORY_RESERVE, Permission.INVENTORY_ISSUE,
        Permission.INVENTORY_RECEIVE, Permission.INVENTORY_STORE_CHECK,
        Permission.BOM_READ,
        Permission.PURCHASE_READ,
        Permission.TASK_READ, Permission.TASK_UPDATE,
        Permission.NOTIFICATION_READ,
        Permission.MASTER_READ,
    ],
    "purchase": [
        Permission.PURCHASE_CREATE, Permission.PURCHASE_READ, Permission.PURCHASE_UPDATE,
        Permission.INVENTORY_READ,
        Permission.TASK_READ, Permission.TASK_UPDATE,
        Permission.NOTIFICATION_READ,
        Permission.DASHBOARD_VIEW,
    ],
    "planning": [
        Permission.PLANNING_CREATE, Permission.PLANNING_READ, Permission.PLANNING_UPDATE,
        Permission.SALES_ORDER_READ,
        Permission.BOM_READ,
        Permission.INVENTORY_READ,
        Permission.PRODUCTION_READ,
        Permission.TASK_READ, Permission.TASK_UPDATE,
        Permission.NOTIFICATION_READ,
        Permission.DASHBOARD_VIEW,
    ],
    "production": [
        Permission.PRODUCTION_READ, Permission.PRODUCTION_START,
        Permission.PRODUCTION_HOLD, Permission.PRODUCTION_RESUME,
        Permission.PRODUCTION_COMPLETE,
        Permission.TASK_READ, Permission.TASK_UPDATE,
        Permission.NOTIFICATION_READ,
    ],
    "qc": [
        Permission.QC_READ, Permission.QC_INSPECT,
        Permission.QC_APPROVE, Permission.QC_REJECT, Permission.QC_REWORK,
        Permission.PRODUCTION_READ,
        Permission.TASK_READ, Permission.TASK_UPDATE,
        Permission.NOTIFICATION_READ,
    ],
    "dispatch": [
        Permission.DISPATCH_READ, Permission.DISPATCH_CREATE,
        Permission.DISPATCH_UPDATE, Permission.DISPATCH_COMPLETE,
        Permission.SALES_ORDER_READ,
        Permission.TASK_READ, Permission.TASK_UPDATE,
        Permission.NOTIFICATION_READ,
    ],
}


# ─── Permissions Constants Class for Convenient Module Usage ──────────────────

class Permissions:
    USER_VIEW = Permission.USER_READ.value
    USER_CREATE = Permission.USER_CREATE.value
    USER_EDIT = Permission.USER_UPDATE.value
    USER_DELETE = Permission.USER_DELETE.value
    USER_MANAGE = Permission.USER_MANAGE.value

    ROLE_VIEW = Permission.ROLE_READ.value
    ROLE_CREATE = Permission.ROLE_CREATE.value
    ROLE_EDIT = Permission.ROLE_UPDATE.value
    ROLE_DELETE = Permission.ROLE_DELETE.value

    SALES_ORDER_VIEW = Permission.SALES_ORDER_READ.value
    SALES_ORDER_CREATE = Permission.SALES_ORDER_CREATE.value
    SALES_ORDER_EDIT = Permission.SALES_ORDER_UPDATE.value
    SALES_ORDER_DELETE = Permission.SALES_ORDER_DELETE.value
    SALES_ORDER_APPROVE = Permission.SALES_ORDER_APPROVE.value

    CUSTOMER_VIEW = Permission.CUSTOMER_READ.value
    CUSTOMER_CREATE = Permission.CUSTOMER_CREATE.value
    CUSTOMER_EDIT = Permission.CUSTOMER_UPDATE.value
    CUSTOMER_DELETE = Permission.CUSTOMER_DELETE.value

    MASTERS_VIEW = Permission.MASTER_READ.value
    MASTERS_MANAGE = Permission.MASTER_UPDATE.value

    TASKS_VIEW = Permission.TASK_READ.value
    TASKS_CREATE = Permission.TASK_CREATE.value
    TASKS_EDIT = Permission.TASK_UPDATE.value
    TASKS_ASSIGN = Permission.TASK_ASSIGN.value
    TASKS_STATUS_CHANGE = Permission.TASK_UPDATE.value
    TASKS_HOLD_RESUME = Permission.TASK_UPDATE.value

    DESIGN_VIEW = Permission.DESIGN_READ.value
    DESIGN_CREATE = Permission.DESIGN_CREATE.value
    DESIGN_EDIT = Permission.DESIGN_UPDATE.value
    DESIGN_DELETE = Permission.DESIGN_UPDATE.value
    DESIGN_CREATE_REVISION = Permission.DESIGN_UPDATE.value
    DESIGN_APPROVE = Permission.DESIGN_APPROVE.value

    BOM_VIEW = Permission.BOM_READ.value
    BOM_CREATE = Permission.BOM_CREATE.value
    BOM_EDIT = Permission.BOM_UPDATE.value
    BOM_STORE_CHECK = Permission.BOM_READ.value
    BOM_APPROVE = Permission.BOM_APPROVE.value

    INVENTORY_VIEW = Permission.INVENTORY_READ.value
    INVENTORY_INWARD = Permission.INVENTORY_RECEIVE.value
    INVENTORY_ISSUE = Permission.INVENTORY_ISSUE.value
    INVENTORY_RESERVE = Permission.INVENTORY_RESERVE.value
    INVENTORY_STORE_CHECK = Permission.INVENTORY_STORE_CHECK.value

    PURCHASE_VIEW = Permission.PURCHASE_READ.value
    PURCHASE_CREATE_PR = Permission.PURCHASE_CREATE.value
    PURCHASE_CREATE_PO = Permission.PURCHASE_CREATE.value
    PURCHASE_APPROVE_PO = Permission.PURCHASE_APPROVE.value
    PURCHASE_RECORD_QUOTATION = Permission.PURCHASE_CREATE.value
    PURCHASE_UPDATE = Permission.PURCHASE_UPDATE.value
    PURCHASE_DELETE = Permission.PURCHASE_UPDATE.value

    PLANNING_VIEW = Permission.PLANNING_READ.value
    PLANNING_CREATE = Permission.PLANNING_CREATE.value
    PLANNING_EDIT = Permission.PLANNING_UPDATE.value

    PRODUCTION_VIEW = Permission.PRODUCTION_READ.value
    PRODUCTION_START_JOB = Permission.PRODUCTION_START.value
    PRODUCTION_UPDATE_STAGE = Permission.PRODUCTION_COMPLETE.value
    PRODUCTION_LOG_OUTPUT = Permission.PRODUCTION_COMPLETE.value

    QC_VIEW = Permission.QC_READ.value
    QC_MANAGE_CHECKLIST = Permission.QC_INSPECT.value
    QC_INSPECT = Permission.QC_INSPECT.value

    DISPATCH_VIEW = Permission.DISPATCH_READ.value
    DISPATCH_CREATE = Permission.DISPATCH_CREATE.value
    DISPATCH_PACK = Permission.DISPATCH_UPDATE.value
    DISPATCH_SHIP = Permission.DISPATCH_UPDATE.value
    DISPATCH_DELIVER = Permission.DISPATCH_COMPLETE.value
    DISPATCH_CREATE_DOC = Permission.DISPATCH_UPDATE.value

    NOTIFICATION_VIEW = Permission.NOTIFICATION_READ.value
    NOTIFICATION_MANAGE = Permission.NOTIFICATION_MANAGE.value

    REPORT_VIEW = Permission.REPORT_VIEW.value
    REPORTS_VIEW = Permission.REPORT_VIEW.value

    DASHBOARD_VIEW = Permission.DASHBOARD_VIEW.value
    DASHBOARD_CONTROL_TOWER = Permission.DASHBOARD_VIEW.value

    AUDIT_LOG_VIEW = Permission.AUDIT_READ.value
