"""
Production Module — Repository Layer
"""

from typing import Optional
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.production.models import (
    ProductionJob,
    ProductionOutput,
    ProductionPlan,
    ProductionStage,
    ProductionStageLog,
)


class ProductionRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    # Plan
    async def create_plan(self, plan: ProductionPlan) -> ProductionPlan:
        self.db.add(plan)
        await self.db.flush()
        return plan

    async def get_plan(self, plan_id: str) -> Optional[ProductionPlan]:
        result = await self.db.execute(
            select(ProductionPlan).where(ProductionPlan.id == plan_id, ProductionPlan.is_deleted.is_(False))
        )
        return result.scalar_one_or_none()

    async def get_plan_by_order(self, sales_order_id: str) -> Optional[ProductionPlan]:
        result = await self.db.execute(
            select(ProductionPlan).where(ProductionPlan.sales_order_id == sales_order_id, ProductionPlan.is_deleted.is_(False))
        )
        return result.scalar_one_or_none()

    async def list_plans(self, offset: int = 0, limit: int = 20) -> tuple[list[ProductionPlan], int]:
        query = select(ProductionPlan).where(ProductionPlan.is_deleted.is_(False))
        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()
        result = await self.db.execute(query.order_by(ProductionPlan.created_at.desc()).offset(offset).limit(limit))
        return list(result.scalars().all()), total

    # Job
    async def create_job(self, job: ProductionJob) -> ProductionJob:
        self.db.add(job)
        await self.db.flush()
        return job

    async def get_job(self, job_id: str) -> Optional[ProductionJob]:
        result = await self.db.execute(
            select(ProductionJob)
            .options(selectinload(ProductionJob.stages))
            .where(ProductionJob.id == job_id, ProductionJob.is_deleted.is_(False))
        )
        return result.scalar_one_or_none()

    async def list_jobs(
        self,
        sales_order_id: Optional[str] = None,
        status: Optional[str] = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[ProductionJob], int]:
        query = select(ProductionJob).where(ProductionJob.is_deleted.is_(False))
        if sales_order_id:
            query = query.where(ProductionJob.sales_order_id == sales_order_id)
        if status:
            query = query.where(ProductionJob.status == status)

        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        result = await self.db.execute(
            query.options(selectinload(ProductionJob.stages))
            .order_by(ProductionJob.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(result.scalars().all()), total

    # Stage
    async def add_stage(self, stage: ProductionStage) -> ProductionStage:
        self.db.add(stage)
        await self.db.flush()
        return stage

    async def get_stage(self, stage_id: str) -> Optional[ProductionStage]:
        result = await self.db.execute(
            select(ProductionStage)
            .options(selectinload(ProductionStage.job))
            .where(ProductionStage.id == stage_id)
        )
        return result.scalar_one_or_none()

    async def add_stage_log(self, log: ProductionStageLog) -> ProductionStageLog:
        self.db.add(log)
        await self.db.flush()
        return log

    # Output
    async def add_output(self, output: ProductionOutput) -> ProductionOutput:
        self.db.add(output)
        await self.db.flush()
        return output

    async def list_outputs(self, job_id: str) -> list[ProductionOutput]:
        result = await self.db.execute(
            select(ProductionOutput).where(ProductionOutput.job_id == job_id).order_by(ProductionOutput.created_at.desc())
        )
        return list(result.scalars().all())
