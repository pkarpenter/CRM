"""
Quality Control Module — Service Layer
"""

from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.modules.production.models import ProductionJob
from app.modules.quality_control.models import (
    QCChecklistItem,
    QCChecklistMaster,
    QCInspection,
    QCInspectionItem,
    QCReworkRecord,
)
from app.modules.quality_control.repository import QCRepository
from app.modules.quality_control.schemas import (
    QCChecklistCreate,
    QCInspectionCreate,
)


class QCService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = QCRepository(db)

    # Checklist
    async def create_checklist(self, data: QCChecklistCreate, user_id: str) -> QCChecklistMaster:
        checklist = QCChecklistMaster(
            id=str(uuid4()),
            name=data.name,
            description=data.description,
            is_active=True,
            created_by=user_id,
        )
        await self.repo.create_checklist(checklist)

        for it in data.items:
            item = QCChecklistItem(
                id=str(uuid4()),
                checklist_id=checklist.id,
                item_number=it.item_number,
                parameter=it.parameter,
                specification=it.specification,
                method=it.method,
                acceptance_criteria=it.acceptance_criteria,
                is_critical=it.is_critical,
            )
            await self.repo.add_checklist_item(item)

        await self.db.commit()
        checklists = await self.repo.list_checklists()
        return next((c for c in checklists if c.id == checklist.id), checklist)

    async def list_checklists(self) -> list[QCChecklistMaster]:
        return await self.repo.list_checklists()

    # Inspections
    async def create_inspection(self, data: QCInspectionCreate, user_id: str) -> QCInspection:
        now = datetime.now(timezone.utc)
        count = await self.repo.get_inspection_count_for_job(data.production_job_id)
        inspection_number = count + 1

        inspection = QCInspection(
            id=str(uuid4()),
            production_job_id=data.production_job_id,
            sales_order_id=data.sales_order_id,
            checklist_id=data.checklist_id,
            inspection_number=inspection_number,
            inspector_id=user_id,
            inspected_at=now,
            result=data.result,
            overall_remarks=data.overall_remarks,
            rework_count=count if data.result == "REWORK" else 0,
            created_by=user_id,
        )
        await self.repo.create_inspection(inspection)

        for it in data.items:
            item = QCInspectionItem(
                id=str(uuid4()),
                inspection_id=inspection.id,
                checklist_item_id=it.checklist_item_id,
                parameter=it.parameter,
                specification=it.specification,
                observed_value=it.observed_value,
                is_pass=it.is_pass,
                remarks=it.remarks,
            )
            await self.repo.add_inspection_item(item)

        # Handle REWORK action
        if data.result == "REWORK":
            rework = QCReworkRecord(
                id=str(uuid4()),
                inspection_id=inspection.id,
                production_job_id=data.production_job_id,
                rework_number=inspection_number,
                reason=data.rework_reason or data.overall_remarks or "Quality defect identified",
                rework_instructions=data.rework_instructions,
                status="PENDING",
                created_by=user_id,
            )
            await self.repo.create_rework(rework)

            # Update production job
            job_res = await self.db.get(ProductionJob, data.production_job_id)
            if job_res:
                job_res.status = "REWORK"
                job_res.rework_count += 1
        elif data.result == "APPROVED":
            job_res = await self.db.get(ProductionJob, data.production_job_id)
            if job_res:
                job_res.status = "QC_APPROVED"

        await self.db.commit()
        return await self.repo.get_inspection(inspection.id)

    async def get_inspection(self, insp_id: str) -> QCInspection:
        insp = await self.repo.get_inspection(insp_id)
        if not insp:
            raise NotFoundError("Inspection not found")
        return insp

    async def list_inspections(self, production_job_id: Optional[str] = None, sales_order_id: Optional[str] = None, page: int = 1, page_size: int = 20):
        offset = (page - 1) * page_size
        return await self.repo.list_inspections(production_job_id, sales_order_id, offset, page_size)

    async def list_reworks(self, production_job_id: Optional[str] = None):
        return await self.repo.list_reworks(production_job_id)
