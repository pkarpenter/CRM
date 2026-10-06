"""
Production Module — Service Layer
"""

from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.modules.masters.models import ProductionStageMaster
from app.modules.production.models import (
    ProductionJob,
    ProductionOutput,
    ProductionPlan,
    ProductionStage,
    ProductionStageLog,
)
from app.modules.production.repository import ProductionRepository
from app.modules.production.schemas import (
    ProductionJobCreate,
    ProductionOutputCreate,
    ProductionPlanCreate,
    ProductionPlanUpdate,
    ProductionStageActionRequest,
)


class ProductionService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = ProductionRepository(db)

    # Plans
    async def create_plan(self, data: ProductionPlanCreate, user_id: str) -> ProductionPlan:
        existing = await self.repo.get_plan_by_order(data.sales_order_id)
        if existing:
            raise ConflictError("A production plan already exists for this sales order")

        plan = ProductionPlan(
            id=str(uuid4()),
            sales_order_id=data.sales_order_id,
            status="DRAFT",
            original_delivery_date=data.original_delivery_date,
            planned_start_date=data.planned_start_date,
            planned_end_date=data.planned_end_date,
            assigned_to=data.assigned_to,
            quantity=data.quantity,
            remarks=data.remarks,
            created_by=user_id,
        )
        await self.repo.create_plan(plan)
        await self.db.commit()
        return plan

    async def update_plan(self, plan_id: str, data: ProductionPlanUpdate, user_id: str) -> ProductionPlan:
        plan = await self.repo.get_plan(plan_id)
        if not plan:
            raise NotFoundError("Production plan not found")
        for k, v in data.model_dump(exclude_unset=True).items():
            setattr(plan, k, v)
        plan.updated_by = user_id
        await self.db.commit()
        return plan

    async def list_plans(self, page: int = 1, page_size: int = 20):
        offset = (page - 1) * page_size
        return await self.repo.list_plans(offset, page_size)

    # Jobs
    async def create_job(self, data: ProductionJobCreate, user_id: str) -> ProductionJob:
        now = datetime.now(timezone.utc)
        seq_count = (await self.db.execute(select(func.count(ProductionJob.id)))).scalar_one()
        job_number = f"JOB-{now.year}-{seq_count + 1:04d}"

        job = ProductionJob(
            id=str(uuid4()),
            job_number=job_number,
            sales_order_id=data.sales_order_id,
            production_plan_id=data.production_plan_id,
            status="NOT_STARTED",
            quantity=data.quantity,
            completed_quantity=0,
            rework_count=0,
            remarks=data.remarks,
            created_by=user_id,
        )
        await self.repo.create_job(job)

        # Populate stages from master
        stages_result = await self.db.execute(
            select(ProductionStageMaster).where(ProductionStageMaster.is_deleted.is_(False)).order_by(ProductionStageMaster.sequence.asc())
        )
        stage_masters = list(stages_result.scalars().all())

        if stage_masters:
            job.current_stage = stage_masters[0].name
            for sm in stage_masters:
                st = ProductionStage(
                    id=str(uuid4()),
                    job_id=job.id,
                    stage_master_id=sm.id,
                    stage_name=sm.name,
                    sequence=sm.sequence,
                    status="NOT_STARTED",
                )
                await self.repo.add_stage(st)

        await self.db.commit()
        return await self.repo.get_job(job.id)

    async def get_job(self, job_id: str) -> ProductionJob:
        job = await self.repo.get_job(job_id)
        if not job:
            raise NotFoundError("Production job not found")
        return job

    async def list_jobs(self, sales_order_id: Optional[str] = None, status: Optional[str] = None, page: int = 1, page_size: int = 20):
        offset = (page - 1) * page_size
        return await self.repo.list_jobs(sales_order_id, status, offset, page_size)

    # Stage Actions
    async def perform_stage_action(self, stage_id: str, data: ProductionStageActionRequest, user_id: str) -> ProductionStage:
        stage = await self.repo.get_stage(stage_id)
        if not stage:
            raise NotFoundError("Production stage not found")

        now = datetime.now(timezone.utc)
        action = data.action

        if action == "START":
            stage.status = "IN_PROGRESS"
            if not stage.started_at:
                stage.started_at = now
            if stage.job and stage.job.status == "NOT_STARTED":
                stage.job.status = "IN_PROGRESS"
                stage.job.started_at = now
        elif action == "HOLD":
            stage.status = "ON_HOLD"
            if stage.job:
                stage.job.status = "ON_HOLD"
        elif action == "RESUME":
            stage.status = "IN_PROGRESS"
            if stage.job:
                stage.job.status = "IN_PROGRESS"
        elif action == "COMPLETE":
            stage.status = "COMPLETED"
            stage.completed_at = now
            if data.quantity_out is not None:
                stage.quantity_out = data.quantity_out

            # Check if all stages completed
            if stage.job:
                all_completed = all(s.status == "COMPLETED" for s in stage.job.stages if s.id != stage.id)
                if all_completed:
                    stage.job.status = "COMPLETED"
                    stage.job.completed_at = now
                    stage.job.completed_quantity = stage.job.quantity

        # Record immutable stage log
        log = ProductionStageLog(
            id=str(uuid4()),
            stage_id=stage.id,
            action=action,
            performed_by=user_id,
            performed_at=now,
            remarks=data.remarks,
        )
        await self.repo.add_stage_log(log)

        await self.db.commit()
        return stage

    # Output
    async def record_output(self, data: ProductionOutputCreate, user_id: str) -> ProductionOutput:
        output = ProductionOutput(
            id=str(uuid4()),
            job_id=data.job_id,
            stage_id=data.stage_id,
            quantity=data.quantity,
            is_good=data.is_good,
            remarks=data.remarks,
            created_by=user_id,
        )
        await self.repo.add_output(output)
        await self.db.commit()
        return output
