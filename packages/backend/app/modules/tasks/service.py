"""
Tasks Module — Service Layer
"""

from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants import TaskStatus
from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.modules.tasks.models import Hold, Task
from app.modules.tasks.repository import TaskRepository
from app.modules.tasks.schemas import (
    TaskAssignRequest,
    TaskCreate,
    TaskHoldRequest,
    TaskResumeRequest,
    TaskStatusUpdateRequest,
    TaskUpdate,
)


class TaskService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = TaskRepository(db)

    async def get_task(self, task_id: str, load_holds: bool = False) -> Task:
        task = await self.repo.get_by_id(task_id, load_holds=load_holds)
        if not task:
            raise NotFoundError("Task not found")
        return task

    async def list_tasks(
        self,
        page: int = 1,
        page_size: int = 20,
        sales_order_id: Optional[str] = None,
        department_id: Optional[str] = None,
        assigned_to: Optional[str] = None,
        status: Optional[str] = None,
        task_type: Optional[str] = None,
        priority: Optional[str] = None,
        search: Optional[str] = None,
    ) -> tuple[list[Task], int]:
        offset = (page - 1) * page_size
        return await self.repo.list_tasks(
            offset=offset,
            limit=page_size,
            sales_order_id=sales_order_id,
            department_id=department_id,
            assigned_to=assigned_to,
            status=status,
            task_type=task_type,
            priority=priority,
            search=search,
        )

    async def create_task(self, data: TaskCreate, created_by: str) -> Task:
        task = Task(
            id=str(uuid4()),
            sales_order_id=data.sales_order_id,
            department_id=data.department_id,
            task_type=data.task_type,
            stage=data.stage,
            priority=data.priority,
            title=data.title,
            remarks=data.remarks,
            allowed_days=data.allowed_days,
            assigned_to=data.assigned_to,
            assigned_at=datetime.now(timezone.utc) if data.assigned_to else None,
            target_date=data.target_date,
            status=TaskStatus.ASSIGNED if data.assigned_to else TaskStatus.NOT_STARTED,
            created_by=created_by,
        )
        await self.repo.create(task)
        await self.db.commit()
        return task

    async def update_task(self, task_id: str, data: TaskUpdate, updated_by: str) -> Task:
        task = await self.get_task(task_id)
        for k, v in data.model_dump(exclude_unset=True).items():
            setattr(task, k, v)
        task.updated_by = updated_by
        await self.db.commit()
        return task

    async def assign_task(self, task_id: str, data: TaskAssignRequest, assigned_by: str) -> Task:
        task = await self.get_task(task_id)
        task.assigned_to = data.assigned_to
        task.assigned_at = datetime.now(timezone.utc)
        if task.status == TaskStatus.NOT_STARTED:
            task.status = TaskStatus.ASSIGNED
        task.updated_by = assigned_by
        await self.db.commit()
        return task

    async def start_task(self, task_id: str, user_id: str) -> Task:
        task = await self.get_task(task_id)
        if task.status == TaskStatus.COMPLETED:
            raise ConflictError("Task is already completed")
        if task.status == TaskStatus.ON_HOLD:
            raise ConflictError("Task is on hold. Resume it first.")

        task.status = TaskStatus.IN_PROGRESS
        if not task.started_at:
            task.started_at = datetime.now(timezone.utc)
        task.updated_by = user_id
        await self.db.commit()
        return task

    async def complete_task(self, task_id: str, result_val: Optional[str], remarks: Optional[str], user_id: str) -> Task:
        task = await self.get_task(task_id)
        if task.status == TaskStatus.ON_HOLD:
            raise ConflictError("Cannot complete a task that is on hold")

        now = datetime.now(timezone.utc)
        task.status = TaskStatus.COMPLETED
        task.completed_at = now
        if result_val:
            task.result = result_val
        if remarks:
            task.remarks = remarks
        task.updated_by = user_id

        # Calculate delay
        if task.target_date and now > task.target_date:
            delay = (now - task.target_date).days
            task.delay_days = max(0, int(delay - task.hold_days_total))

        await self.db.commit()
        return task

    async def hold_task(self, task_id: str, data: TaskHoldRequest, user_id: str) -> Hold:
        task = await self.get_task(task_id)
        if task.status == TaskStatus.ON_HOLD:
            raise ConflictError("Task is already on hold")
        if task.status == TaskStatus.COMPLETED:
            raise ConflictError("Cannot hold a completed task")

        now = datetime.now(timezone.utc)
        hold = Hold(
            id=str(uuid4()),
            task_id=task.id,
            hold_date=now,
            reason=data.reason,
            hold_by=user_id,
            expected_resume_date=data.expected_resume_date,
            remarks=data.remarks,
            is_active=True,
            created_by=user_id,
        )
        task.status = TaskStatus.ON_HOLD
        task.updated_by = user_id

        await self.repo.create_hold(hold)
        await self.db.commit()
        return hold

    async def resume_task(self, task_id: str, data: TaskResumeRequest, user_id: str) -> Task:
        task = await self.get_task(task_id)
        if task.status != TaskStatus.ON_HOLD:
            raise ConflictError("Task is not on hold")

        active_hold = await self.repo.get_active_hold(task.id)
        now = datetime.now(timezone.utc)

        if active_hold:
            active_hold.resume_date = now
            active_hold.resume_by = user_id
            active_hold.is_active = False
            duration_hours = (now - active_hold.hold_date).total_seconds() / 3600.0
            active_hold.hold_duration_hours = round(duration_hours, 2)
            if data.remarks:
                active_hold.remarks = (active_hold.remarks or "") + f" | Resume: {data.remarks}"

            task.hold_days_total += round(duration_hours / 24.0, 2)

        task.status = TaskStatus.IN_PROGRESS if task.started_at else TaskStatus.ASSIGNED
        task.updated_by = user_id
        await self.db.commit()
        return task

    async def get_task_holds(self, task_id: str) -> list[Hold]:
        return await self.repo.get_holds_for_task(task_id)
