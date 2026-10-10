"""
Design Module — Service Layer
"""

from datetime import datetime, timedelta, timezone
from typing import Optional
from uuid import uuid4
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants import DEFAULT_DEPARTMENT_ALLOWED_DAYS, TaskStatus, TaskType
from app.core.exceptions import ConflictError, NotFoundError
from app.modules.auth.models import Department, User
from app.modules.bom.models import BOMHeader
from app.modules.design.models import (
    DesignDocument,
    Drawing,
    DrawingApproval,
    DrawingRevision,
    DrawingRevisionCycle,
)
from app.modules.design.repository import DesignRepository
from app.modules.design.schemas import (
    DesignDocumentCreate,
    DrawingApprovalRequest,
    DrawingCreate,
    DrawingRevisionCreate,
    DrawingUpdate,
)
from app.modules.notifications.models import Notification
from app.modules.sales_orders.models import SalesOrder
from app.modules.tasks.models import Task



class DesignService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = DesignRepository(db)

    async def get_drawing(self, drawing_id: str) -> Drawing:
        drawing = await self.repo.get_drawing_by_id(drawing_id)
        if not drawing:
            raise NotFoundError("Drawing not found")
        return drawing

    async def list_drawings(
        self,
        sales_order_id: Optional[str] = None,
        status: Optional[str] = None,
        search: Optional[str] = None,
        page: int = 1,
        page_size: int = 50,
    ) -> tuple[list[Drawing], int]:
        offset = (page - 1) * page_size
        return await self.repo.list_drawings(
            sales_order_id=sales_order_id,
            status=status,
            search=search,
            offset=offset,
            limit=page_size,
        )

    async def create_drawing(self, data: DrawingCreate, user_id: str) -> Drawing:
        existing = await self.repo.get_drawing_by_number(data.drawing_number)
        if existing:
            raise ConflictError(f"Drawing number '{data.drawing_number}' already exists")

        now = datetime.now(timezone.utc)
        drawing = Drawing(
            id=str(uuid4()),
            drawing_number=data.drawing_number,
            sales_order_id=data.sales_order_id,
            title=data.title,
            description=data.description,
            customer_name=data.customer_name,
            product_description=data.product_description,
            quantity=data.quantity if data.quantity is not None else 1.0,
            assigned_to=data.assigned_to,
            design_start_date=data.design_start_date,
            target_completion_date=data.target_completion_date,
            actual_completion_date=data.actual_completion_date,
            current_revision=data.current_revision or "Rev A",
            status=data.status or "Pending",
            created_by=user_id,
        )
        await self.repo.create_drawing(drawing)

        # Create initial revision
        rev = DrawingRevision(
            id=str(uuid4()),
            drawing_id=drawing.id,
            revision_number=drawing.current_revision,
            file_path=data.initial_file_path,
            file_name=data.initial_file_name,
            notes=data.notes,
            uploaded_by=user_id,
            uploaded_at=now,
            created_by=user_id,
        )
        await self.repo.create_revision(rev)

        # Create initial documents if any provided
        if data.documents:
            for doc_in in data.documents:
                doc = DesignDocument(
                    id=str(uuid4()),
                    drawing_id=drawing.id,
                    doc_type=doc_in.doc_type,
                    file_name=doc_in.file_name,
                    file_url=doc_in.file_url,
                    file_size=doc_in.file_size,
                    file_type=doc_in.file_type,
                    revision=doc_in.revision or drawing.current_revision,
                    notes=doc_in.notes,
                    uploaded_by=doc_in.uploaded_by or user_id,
                    uploaded_at=now,
                    created_by=user_id,
                )
                await self.repo.create_document(doc)

        await self.db.commit()
        return await self.get_drawing(drawing.id)

    async def update_drawing(self, drawing_id: str, data: DrawingUpdate, user_id: str) -> Drawing:
        drawing = await self.get_drawing(drawing_id)

        if data.drawing_number and data.drawing_number != drawing.drawing_number:
            existing = await self.repo.get_drawing_by_number(data.drawing_number)
            if existing and existing.id != drawing.id:
                raise ConflictError(f"Drawing number '{data.drawing_number}' already exists")
            drawing.drawing_number = data.drawing_number

        if data.sales_order_id is not None:
            drawing.sales_order_id = data.sales_order_id or None
        if data.title is not None:
            drawing.title = data.title
        if data.description is not None:
            drawing.description = data.description
        if data.customer_name is not None:
            drawing.customer_name = data.customer_name
        if data.product_description is not None:
            drawing.product_description = data.product_description
        if data.quantity is not None:
            drawing.quantity = data.quantity
        if data.assigned_to is not None:
            drawing.assigned_to = data.assigned_to
        if data.design_start_date is not None:
            drawing.design_start_date = data.design_start_date
        if data.target_completion_date is not None:
            drawing.target_completion_date = data.target_completion_date
        if data.actual_completion_date is not None:
            drawing.actual_completion_date = data.actual_completion_date
        if data.current_revision is not None:
            drawing.current_revision = data.current_revision
        if data.status is not None:
            drawing.status = data.status

        drawing.updated_by = user_id
        await self.db.commit()
        return await self.get_drawing(drawing.id)

    async def delete_drawing(self, drawing_id: str, user_id: str) -> None:
        drawing = await self.get_drawing(drawing_id)
        await self.repo.delete_drawing(drawing)
        await self.db.commit()

    async def add_document(self, drawing_id: str, data: DesignDocumentCreate, user_id: str) -> DesignDocument:
        drawing = await self.get_drawing(drawing_id)
        now = datetime.now(timezone.utc)
        doc = DesignDocument(
            id=str(uuid4()),
            drawing_id=drawing.id,
            doc_type=data.doc_type,
            file_name=data.file_name,
            file_url=data.file_url,
            file_size=data.file_size,
            file_type=data.file_type,
            revision=data.revision or drawing.current_revision,
            notes=data.notes,
            uploaded_by=data.uploaded_by or user_id,
            uploaded_at=now,
            created_by=user_id,
        )
        await self.repo.create_document(doc)
        drawing.updated_by = user_id
        await self.db.commit()
        return doc

    async def delete_document(self, drawing_id: str, doc_id: str, user_id: str) -> None:
        doc = await self.repo.get_document(doc_id)
        if not doc or doc.drawing_id != drawing_id:
            raise NotFoundError("Document not found")
        await self.repo.delete_document(doc)
        await self.db.commit()

    async def add_revision(self, drawing_id: str, data: DrawingRevisionCreate, user_id: str) -> DrawingRevision:
        drawing = await self.get_drawing(drawing_id)

        if data.revision_number:
            next_rev_char = data.revision_number
        else:
            # Compute next revision letter: Rev A -> Rev B or A -> B
            cur = drawing.current_revision.replace("Rev", "").strip()
            if cur.isalpha():
                next_letter = chr(ord(cur[-1]) + 1)
                next_rev_char = f"Rev {next_letter}"
            else:
                next_rev_char = f"Rev {len(drawing.revisions) + 1}"

        drawing.current_revision = next_rev_char
        drawing.status = "Under Preparation"
        drawing.updated_by = user_id

        now = datetime.now(timezone.utc)
        revision = DrawingRevision(
            id=str(uuid4()),
            drawing_id=drawing.id,
            revision_number=next_rev_char,
            file_path=data.file_path,
            file_name=data.file_name,
            file_size=data.file_size,
            notes=data.notes,
            uploaded_by=user_id,
            uploaded_at=now,
            created_by=user_id,
        )
        await self.repo.create_revision(revision)
        await self.db.commit()
        return revision

    async def approve_revision(
        self,
        revision_id: str,
        data: DrawingApprovalRequest,
        user_id: str,
    ) -> DrawingApproval:
        revision = await self.repo.get_revision(revision_id)
        if not revision:
            raise NotFoundError("Revision not found")

        now = datetime.now(timezone.utc)
        approval = DrawingApproval(
            id=str(uuid4()),
            revision_id=revision.id,
            action=data.action,
            comments=data.comments,
            approved_by=user_id,
            approved_at=now,
            created_by=user_id,
        )
        await self.repo.create_approval(approval)

        drawing = revision.drawing
        if drawing:
            # 1. Module 11 Cycle Time Tracking: compute duration for this revision cycle
            start_time = revision.uploaded_at or drawing.created_at or now
            if start_time.tzinfo is None:
                start_time = start_time.replace(tzinfo=timezone.utc)
            now_utc = now if now.tzinfo is not None else now.replace(tzinfo=timezone.utc)
            duration_hours = max(0.1, round((now_utc - start_time).total_seconds() / 3600.0, 2))


            cycles_res = await self.db.execute(
                select(func.count(DrawingRevisionCycle.id)).where(DrawingRevisionCycle.drawing_id == drawing.id)
            )
            cycle_count = int(cycles_res.scalar_one() or 0) + 1

            rev_cycle = DrawingRevisionCycle(
                id=str(uuid4()),
                drawing_id=drawing.id,
                revision_number=revision.revision_number,
                cycle_number=cycle_count,
                start_time=start_time,
                review_time=now,
                duration_hours=duration_hours,
                action=data.action,
                comments=data.comments,
                reviewer_id=user_id,
            )
            self.db.add(rev_cycle)

            # Fetch linked sales order if any
            sales_order = None
            if drawing.sales_order_id:
                so_res = await self.db.execute(
                    select(SalesOrder).where(SalesOrder.id == drawing.sales_order_id)
                )
                sales_order = so_res.scalar_one_or_none()

            if data.action in ("APPROVED", "Approved"):
                drawing.status = "Approved"
                drawing.actual_completion_date = now
                drawing.updated_by = user_id

                if drawing.sales_order_id:
                    # Complete active Design tasks for this sales order
                    task_res = await self.db.execute(
                        select(Task).where(
                            Task.sales_order_id == drawing.sales_order_id,
                            Task.task_type == TaskType.DESIGN,
                            Task.status != TaskStatus.COMPLETED,
                        )
                    )
                    for t in task_res.scalars().all():
                        t.status = TaskStatus.COMPLETED
                        t.completed_at = now
                        t.result = "APPROVED"

                    # Progress Sales Order state
                    if sales_order and sales_order.status in ("CONFIRMED", "IN_DESIGN"):
                        sales_order.status = "DESIGN_APPROVED"

                    # Determine BOM department allowed days (SLA: default 1 day)
                    dept_res = await self.db.execute(
                        select(Department).where(func.lower(Department.name) == "bom")
                    )
                    bom_dept = dept_res.scalar_one_or_none()
                    allowed_days = bom_dept.allowed_days if bom_dept else DEFAULT_DEPARTMENT_ALLOWED_DAYS.get("BOM", 1)
                    target_date = now + timedelta(days=allowed_days)

                    # Trigger: Automatically create a Task for the BOM Department
                    bom_task_res = await self.db.execute(
                        select(Task).where(
                            Task.sales_order_id == drawing.sales_order_id,
                            Task.task_type == TaskType.BOM,
                            Task.status != TaskStatus.COMPLETED,
                        )
                    )
                    existing_bom_task = bom_task_res.scalars().first()
                    bom_task_id = None

                    if not existing_bom_task:
                        new_bom_task = Task(
                            id=str(uuid4()),
                            sales_order_id=drawing.sales_order_id,
                            department_id=bom_dept.id if bom_dept else None,
                            task_type=TaskType.BOM,
                            stage="BOM Preparation",
                            status=TaskStatus.NOT_STARTED,
                            priority=sales_order.priority if sales_order else "MEDIUM",
                            title=f"Prepare BOM for {sales_order.order_number if sales_order else drawing.drawing_number}",
                            allowed_days=allowed_days,
                            target_date=target_date,
                            created_by=user_id,
                        )
                        self.db.add(new_bom_task)
                        bom_task_id = new_bom_task.id
                    else:
                        bom_task_id = existing_bom_task.id

                    # Create initial BOMHeader if one doesn't exist
                    bom_hdr_res = await self.db.execute(
                        select(BOMHeader).where(BOMHeader.sales_order_id == drawing.sales_order_id)
                    )
                    existing_bom_hdr = bom_hdr_res.scalar_one_or_none()
                    if not existing_bom_hdr:
                        bom_num = f"BOM-{sales_order.order_number}" if sales_order else f"BOM-{drawing.drawing_number}"
                        new_bom_hdr = BOMHeader(
                            id=str(uuid4()),
                            sales_order_id=drawing.sales_order_id,
                            drawing_id=drawing.id,
                            task_id=bom_task_id,
                            bom_number=bom_num,
                            status="Pending",
                            version=1,
                            is_validated=False,
                            created_by=user_id,
                        )
                        self.db.add(new_bom_hdr)
                    else:
                        existing_bom_hdr.drawing_id = drawing.id

                    # Notify BOM Department
                    notif = Notification(
                        id=str(uuid4()),
                        user_id=user_id,
                        type="SUCCESS",
                        title=f"Drawing Approved: {drawing.drawing_number}",
                        message=f"Drawing {drawing.drawing_number} has been approved. BOM preparation task has been automatically assigned (SLA: {allowed_days} day).",
                        sales_order_id=drawing.sales_order_id,
                        entity_type="BOM",
                        action_url="/bom",
                        is_read=False,
                    )
                    self.db.add(notif)

            elif data.action in ("REVISION_REQUIRED", "Revision Required"):
                drawing.status = "Revision Required"
                drawing.updated_by = user_id

                # Increment Revision Number: Rev A -> Rev B
                cur = drawing.current_revision.replace("Rev", "").strip()
                if cur.isalpha():
                    next_letter = chr(ord(cur[-1]) + 1)
                    next_rev = f"Rev {next_letter}"
                else:
                    next_rev = f"Rev {len(drawing.revisions) + 1}"

                drawing.current_revision = next_rev

                new_rev = DrawingRevision(
                    id=str(uuid4()),
                    drawing_id=drawing.id,
                    revision_number=next_rev,
                    notes=f"Revision requested by approver: {data.comments or 'None'}",
                    uploaded_by=user_id,
                    uploaded_at=now,
                    created_by=user_id,
                )
                self.db.add(new_rev)

                # Return task to Design with approver comments
                if drawing.sales_order_id:
                    task_res = await self.db.execute(
                        select(Task).where(
                            Task.sales_order_id == drawing.sales_order_id,
                            Task.task_type == TaskType.DESIGN,
                        )
                    )
                    des_task = task_res.scalars().first()
                    if des_task:
                        des_task.status = TaskStatus.IN_PROGRESS
                        des_task.remarks = f"Revision Required: {data.comments or 'Comments not specified'}"
                        des_task.target_date = now + timedelta(days=des_task.allowed_days or 2)
                        des_task.updated_by = user_id

                # Notify Design department on revision
                notif = Notification(
                    id=str(uuid4()),
                    user_id=user_id,
                    type="WARNING",
                    title=f"Drawing Revision Required: {drawing.drawing_number}",
                    message=f"Drawing {drawing.drawing_number} returned to Design for {next_rev}. Approver Comments: {data.comments or 'None'}",
                    sales_order_id=drawing.sales_order_id,
                    entity_type="DRAWING",
                    action_url="/design",
                    is_read=False,
                )
                self.db.add(notif)

            else:
                drawing.status = data.action
                drawing.updated_by = user_id

        await self.db.commit()
        return approval

    async def get_revision_cycles(self, drawing_id: str) -> list[DrawingRevisionCycle]:
        """Fetch all revision cycle time records (Module 11) for a drawing."""
        query = (
            select(DrawingRevisionCycle)
            .where(DrawingRevisionCycle.drawing_id == drawing_id)
            .order_by(DrawingRevisionCycle.cycle_number.asc())
        )
        result = await self.db.execute(query)
        return list(result.scalars().all())


