"""
Quality Control Module — Repository Layer
"""

from typing import Optional
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.quality_control.models import (
    QCChecklistItem,
    QCChecklistMaster,
    QCInspection,
    QCInspectionItem,
    QCReworkRecord,
)


class QCRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    # Checklist
    async def create_checklist(self, checklist: QCChecklistMaster) -> QCChecklistMaster:
        self.db.add(checklist)
        await self.db.flush()
        return checklist

    async def add_checklist_item(self, item: QCChecklistItem) -> QCChecklistItem:
        self.db.add(item)
        await self.db.flush()
        return item

    async def list_checklists(self) -> list[QCChecklistMaster]:
        result = await self.db.execute(
            select(QCChecklistMaster)
            .options(selectinload(QCChecklistMaster.items))
            .where(QCChecklistMaster.is_deleted.is_(False))
        )
        return list(result.scalars().all())

    # Inspection
    async def get_inspection_count_for_job(self, job_id: str) -> int:
        result = await self.db.execute(
            select(func.count(QCInspection.id)).where(QCInspection.production_job_id == job_id)
        )
        return result.scalar_one()

    async def create_inspection(self, insp: QCInspection) -> QCInspection:
        self.db.add(insp)
        await self.db.flush()
        return insp

    async def add_inspection_item(self, item: QCInspectionItem) -> QCInspectionItem:
        self.db.add(item)
        await self.db.flush()
        return item

    async def get_inspection(self, insp_id: str) -> Optional[QCInspection]:
        result = await self.db.execute(
            select(QCInspection)
            .options(selectinload(QCInspection.inspection_items))
            .where(QCInspection.id == insp_id)
        )
        return result.scalar_one_or_none()

    async def list_inspections(
        self,
        production_job_id: Optional[str] = None,
        sales_order_id: Optional[str] = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[QCInspection], int]:
        query = select(QCInspection)
        if production_job_id:
            query = query.where(QCInspection.production_job_id == production_job_id)
        if sales_order_id:
            query = query.where(QCInspection.sales_order_id == sales_order_id)

        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        result = await self.db.execute(
            query.order_by(QCInspection.inspected_at.desc()).offset(offset).limit(limit)
        )
        return list(result.scalars().all()), total

    # Rework
    async def create_rework(self, rework: QCReworkRecord) -> QCReworkRecord:
        self.db.add(rework)
        await self.db.flush()
        return rework

    async def list_reworks(self, production_job_id: Optional[str] = None) -> list[QCReworkRecord]:
        query = select(QCReworkRecord)
        if production_job_id:
            query = query.where(QCReworkRecord.production_job_id == production_job_id)
        result = await self.db.execute(query.order_by(QCReworkRecord.created_at.desc()))
        return list(result.scalars().all())
