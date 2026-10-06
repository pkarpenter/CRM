"""
Reports Module — API Router
"""

from datetime import datetime
from typing import Any, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiResponse
from app.core.database import get_db
from app.core.permissions import Permissions
from app.modules.auth.dependencies import require_permission
from app.modules.auth.models import User
from app.modules.dispatch.models import Dispatch
from app.modules.inventory.models import StockLedger
from app.modules.production.models import ProductionJob
from app.modules.sales_orders.models import SalesOrder

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/orders-summary", response_model=ApiResponse[dict[str, Any]])
async def orders_summary_report(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.REPORTS_VIEW)),
):
    status_group = await db.execute(
        select(SalesOrder.status, func.count(SalesOrder.id), func.coalesce(func.sum(SalesOrder.total_amount), 0.0))
        .where(SalesOrder.is_deleted.is_(False))
        .group_by(SalesOrder.status)
    )
    rows = [
        {"status": r[0], "count": r[1], "total_amount": float(r[2])}
        for r in status_group.all()
    ]
    return ApiResponse(data={"summary": rows})


@router.get("/production-efficiency", response_model=ApiResponse[dict[str, Any]])
async def production_efficiency_report(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.REPORTS_VIEW)),
):
    total_jobs_res = await db.execute(select(func.count(ProductionJob.id)).where(ProductionJob.is_deleted.is_(False)))
    total_jobs = total_jobs_res.scalar_one()

    completed_jobs_res = await db.execute(
        select(func.count(ProductionJob.id)).where(
            ProductionJob.status == "COMPLETED", ProductionJob.is_deleted.is_(False)
        )
    )
    completed_jobs = completed_jobs_res.scalar_one()

    total_reworks_res = await db.execute(
        select(func.coalesce(func.sum(ProductionJob.rework_count), 0)).where(ProductionJob.is_deleted.is_(False))
    )
    total_reworks = total_reworks_res.scalar_one()

    return ApiResponse(
        data={
            "total_jobs": total_jobs,
            "completed_jobs": completed_jobs,
            "completion_rate": round((completed_jobs / total_jobs * 100.0), 2) if total_jobs > 0 else 0.0,
            "total_reworks": total_reworks,
        }
    )


@router.get("/dispatch-metrics", response_model=ApiResponse[dict[str, Any]])
async def dispatch_metrics_report(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(Permissions.REPORTS_VIEW)),
):
    status_res = await db.execute(
        select(Dispatch.status, func.count(Dispatch.id))
        .where(Dispatch.is_deleted.is_(False))
        .group_by(Dispatch.status)
    )
    return ApiResponse(data={"dispatch_statuses": {s: count for s, count in status_res.all()}})
