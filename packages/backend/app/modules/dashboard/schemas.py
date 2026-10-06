"""
Dashboard / Control Tower Module — Schemas
"""

from typing import Optional
from pydantic import BaseModel


class StatusCount(BaseModel):
    status: str
    count: int


class DeptPendingTasks(BaseModel):
    department_id: Optional[str] = None
    department_name: str
    task_count: int
    overdue_count: int


class BottleneckOrder(BaseModel):
    sales_order_id: str
    order_number: str
    customer_name: str
    current_status: str
    days_in_status: int
    priority: str


class ControlTowerStats(BaseModel):
    total_active_orders: int
    orders_on_time: int
    orders_delayed: int
    on_hold_tasks: int
    active_production_jobs: int
    pending_qc_inspections: int
    material_shortages_count: int
    ready_for_dispatch: int

    orders_by_status: list[StatusCount] = []
    department_workload: list[DeptPendingTasks] = []
    critical_bottlenecks: list[BottleneckOrder] = []
