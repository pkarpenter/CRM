"""
Dashboard / Control Tower Module — Service Layer
"""

from datetime import datetime, timezone
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.auth.models import Department
from app.modules.bom.models import BOMHeader
from app.modules.dashboard.schemas import (
    BottleneckOrder,
    ControlTowerStats,
    DeptPendingTasks,
    StatusCount,
)
from app.modules.dispatch.models import Dispatch
from app.modules.production.models import ProductionJob
from app.modules.quality_control.models import QCInspection
from app.modules.sales_orders.models import SalesOrder
from app.modules.tasks.models import Task


class DashboardService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_control_tower_stats(self) -> ControlTowerStats:
        now = datetime.now(timezone.utc)

        # 1. Total Active Sales Orders
        active_so_query = select(SalesOrder).where(
            SalesOrder.is_deleted.is_(False),
            SalesOrder.status.not_in(["COMPLETED", "CANCELLED"]),
        )
        active_orders = list((await self.db.execute(active_so_query)).scalars().all())
        total_active_orders = len(active_orders)

        orders_delayed = 0
        orders_on_time = 0
        critical_bottlenecks: list[BottleneckOrder] = []

        for o in active_orders:
            eff_delivery = o.revised_delivery_date or o.original_delivery_date
            is_delayed = eff_delivery < now
            if is_delayed:
                orders_delayed += 1
            else:
                orders_on_time += 1

            days_in_status = (now - o.updated_at).days if o.updated_at else 0
            if days_in_status >= 3 or is_delayed or o.priority == "URGENT":
                cust_name = o.customer.company_name if o.customer else "Unknown"
                critical_bottlenecks.append(
                    BottleneckOrder(
                        sales_order_id=o.id,
                        order_number=o.order_number,
                        customer_name=cust_name,
                        current_status=o.status,
                        days_in_status=days_in_status,
                        priority=o.priority,
                    )
                )

        # 2. Orders by Status
        status_group = await self.db.execute(
            select(SalesOrder.status, func.count(SalesOrder.id))
            .where(SalesOrder.is_deleted.is_(False))
            .group_by(SalesOrder.status)
        )
        orders_by_status = [
            StatusCount(status=s, count=c) for s, c in status_group.all()
        ]

        # 3. Tasks On Hold
        on_hold_tasks = (
            await self.db.execute(
                select(func.count(Task.id)).where(Task.status == "ON_HOLD", Task.is_deleted.is_(False))
            )
        ).scalar_one()

        # 4. Active Production Jobs
        active_jobs = (
            await self.db.execute(
                select(func.count(ProductionJob.id)).where(
                    ProductionJob.status.in_(["IN_PROGRESS", "ON_HOLD", "REWORK"]),
                    ProductionJob.is_deleted.is_(False),
                )
            )
        ).scalar_one()

        # 5. Pending QC Inspections (from jobs that are COMPLETED or QC_PENDING)
        pending_qc = (
            await self.db.execute(
                select(func.count(ProductionJob.id)).where(
                    ProductionJob.status == "COMPLETED",
                    ProductionJob.is_deleted.is_(False),
                )
            )
        ).scalar_one()

        # 6. BOM Shortages Count
        shortages_count = (
            await self.db.execute(
                select(func.count(BOMHeader.id)).where(
                    BOMHeader.status == "SHORTAGE",
                    BOMHeader.is_deleted.is_(False),
                )
            )
        ).scalar_one()

        # 7. Ready for Dispatch
        ready_dispatch = (
            await self.db.execute(
                select(func.count(Dispatch.id)).where(
                    Dispatch.status == "READY",
                    Dispatch.is_deleted.is_(False),
                )
            )
        ).scalar_one()

        # 8. Department Workload
        depts_result = await self.db.execute(select(Department).where(Department.is_active.is_(True)))
        departments = list(depts_result.scalars().all())

        department_workload: list[DeptPendingTasks] = []
        for d in departments:
            total_tasks_res = await self.db.execute(
                select(func.count(Task.id)).where(
                    Task.department_id == d.id,
                    Task.status.in_(["NOT_STARTED", "ASSIGNED", "IN_PROGRESS", "ON_HOLD"]),
                    Task.is_deleted.is_(False),
                )
            )
            t_count = total_tasks_res.scalar_one()

            overdue_res = await self.db.execute(
                select(func.count(Task.id)).where(
                    Task.department_id == d.id,
                    Task.status.in_(["NOT_STARTED", "ASSIGNED", "IN_PROGRESS", "ON_HOLD"]),
                    Task.target_date < now,
                    Task.is_deleted.is_(False),
                )
            )
            overdue_count = overdue_res.scalar_one()

            department_workload.append(
                DeptPendingTasks(
                    department_id=d.id,
                    department_name=d.display_name,
                    task_count=t_count,
                    overdue_count=overdue_count,
                )
            )

        return ControlTowerStats(
            total_active_orders=total_active_orders,
            orders_on_time=orders_on_time,
            orders_delayed=orders_delayed,
            on_hold_tasks=on_hold_tasks,
            active_production_jobs=active_jobs,
            pending_qc_inspections=pending_qc,
            material_shortages_count=shortages_count,
            ready_for_dispatch=ready_dispatch,
            orders_by_status=orders_by_status,
            department_workload=department_workload,
            critical_bottlenecks=critical_bottlenecks[:10],
        )
