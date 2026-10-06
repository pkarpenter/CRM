"""
API v1 Router Aggregator
"""

from fastapi import APIRouter

from app.modules.attachments.router import router as attachments_router
from app.modules.audit_logs.router import router as audit_logs_router
from app.modules.auth.router import router as auth_router
from app.modules.bom.router import router as bom_router
from app.modules.customers.router import router as customers_router
from app.modules.dashboard.router import router as dashboard_router
from app.modules.design.router import router as design_router
from app.modules.dispatch.router import router as dispatch_router
from app.modules.inventory.router import router as inventory_router
from app.modules.masters.router import router as masters_router
from app.modules.notifications.router import router as notifications_router
from app.modules.production.router import router as production_router
from app.modules.purchase.router import router as purchase_router
from app.modules.quality_control.router import router as qc_router
from app.modules.reports.router import router as reports_router
from app.modules.sales_orders.router import router as sales_orders_router
from app.modules.search.router import router as search_router
from app.modules.tasks.router import router as tasks_router

api_v1_router = APIRouter(prefix="/api/v1")

api_v1_router.include_router(auth_router)
api_v1_router.include_router(customers_router)
api_v1_router.include_router(masters_router)
api_v1_router.include_router(sales_orders_router)
api_v1_router.include_router(tasks_router)
api_v1_router.include_router(design_router)
api_v1_router.include_router(bom_router)
api_v1_router.include_router(inventory_router)
api_v1_router.include_router(purchase_router)
api_v1_router.include_router(production_router)
api_v1_router.include_router(qc_router)
api_v1_router.include_router(dispatch_router)
api_v1_router.include_router(notifications_router)
api_v1_router.include_router(audit_logs_router)
api_v1_router.include_router(attachments_router)
api_v1_router.include_router(dashboard_router)
api_v1_router.include_router(reports_router)
api_v1_router.include_router(search_router)
