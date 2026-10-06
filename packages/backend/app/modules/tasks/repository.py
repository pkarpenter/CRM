"""
Tasks Module — Repository Layer
"""

from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import func, select, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.tasks.models import Hold, Task


class TaskRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, task_id: str, load_holds: bool = False) -> Optional[Task]:
        query = select(Task).where(Task.id == task_id, Task.is_deleted.is_(False))
        if load_holds:
            query = query.options(selectinload(Task.holds))
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    async def list_tasks(
        self,
        offset: int = 0,
        limit: int = 20,
        sales_order_id: Optional[str] = None,
        department_id: Optional[str] = None,
        assigned_to: Optional[str] = None,
        status: Optional[str] = None,
        task_type: Optional[str] = None,
        priority: Optional[str] = None,
        search: Optional[str] = None,
    ) -> tuple[list[Task], int]:
        query = select(Task).where(Task.is_deleted.is_(False))

        if sales_order_id:
            query = query.where(Task.sales_order_id == sales_order_id)
        if department_id:
            query = query.where(Task.department_id == department_id)
        if assigned_to:
            query = query.where(Task.assigned_to == assigned_to)
        if status:
            query = query.where(Task.status == status)
        if task_type:
            query = query.where(Task.task_type == task_type)
        if priority:
            query = query.where(Task.priority == priority)
        if search:
            pat = f"%{search.lower()}%"
            query = query.where(
                or_(
                    func.lower(Task.title).like(pat),
                    func.lower(Task.remarks).like(pat),
                    func.lower(Task.task_type).like(pat),
                )
            )

        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        query = query.order_by(Task.created_at.desc()).offset(offset).limit(limit)
        result = await self.db.execute(query)
        return list(result.scalars().all()), total

    async def create(self, task: Task) -> Task:
        self.db.add(task)
        await self.db.flush()
        return task

    async def create_hold(self, hold: Hold) -> Hold:
        self.db.add(hold)
        await self.db.flush()
        return hold

    async def get_active_hold(self, task_id: str) -> Optional[Hold]:
        result = await self.db.execute(
            select(Hold).where(
                Hold.task_id == task_id,
                Hold.is_active.is_(True),
                Hold.resume_date.is_(None),
            )
        )
        return result.scalar_one_or_none()

    async def get_holds_for_task(self, task_id: str) -> list[Hold]:
        result = await self.db.execute(
            select(Hold).where(Hold.task_id == task_id).order_by(Hold.hold_date.desc())
        )
        return list(result.scalars().all())
