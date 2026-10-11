"""
Design Module — Service Layer
"""

import time

import structlog
from datetime import datetime, timedelta, timezone
from typing import Optional
from uuid import uuid4
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import raiseload, joinedload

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

logger = structlog.get_logger(__name__)

# ── BOM department row almost never changes: cache it to save 1 WAN round
# trip on every approval (Supabase RTT dominates this endpoint's latency). ──
_BOM_DEPT_CACHE: dict = {"data": None, "ts": 0.0}
_BOM_DEPT_TTL_S = 300.0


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
        created_docs: list[DesignDocument] = []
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
                created_docs.append(doc)

        t0 = time.perf_counter()
        await self.db.commit()
        # NOTE: pehle yahan get_drawing() se FULL graph refetch hota tha
        # (revisions+approvals+documents+sales_order join = drawings POST 11.9s).
        # Response shape ko full graph chahiye, isliye sirf chahiye hue
        # collections refresh karo — sales_order join skip (response me nahi hai).
        # In-memory assignment NAHI (sync validation me MissingGreenlet deta hai).
        await self.db.refresh(drawing, attribute_names=["revisions", "documents"])
        for r in drawing.revisions:
            await self.db.refresh(r, attribute_names=["approvals"])
        logger.info("drawing_created", drawing_id=drawing.id, commit_ms=round((time.perf_counter() - t0) * 1000, 1))
        return drawing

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

    async def _get_bom_dept_cached(self) -> Optional[dict]:
        """BOM department lookup with 5-min in-process cache (saves 1 WAN RTT). Stores pure primitives to avoid DetachedInstanceError."""
        now_ts = time.monotonic()
        cached = _BOM_DEPT_CACHE
        if cached.get("data") is not None and (now_ts - cached.get("ts", 0.0) < _BOM_DEPT_TTL_S):
            return cached["data"]
        dept_res = await self.db.execute(
            select(Department.id, Department.allowed_days).where(func.lower(Department.name) == "bom")
        )
        row = dept_res.first()
        if row:
            data = {"id": str(row[0]), "allowed_days": int(row[1]) if row[1] is not None else 1}
        else:
            data = None
        cached["data"] = data
        cached["ts"] = now_ts
        return data

    async def approve_revision(
        self,
        revision_id: str,
        data: DrawingApprovalRequest,
        user_id: str,
    ) -> DrawingApproval:
        t0 = time.perf_counter()

        # 1. Fetch revision, drawing, sales order, and approvals in a single query with joinedload (saves 3 WAN RTTs)
        rev_res = await self.db.execute(
            select(DrawingRevision)
            .options(
                joinedload(DrawingRevision.drawing).joinedload(Drawing.sales_order),
                joinedload(DrawingRevision.approvals),
                joinedload(DrawingRevision.drawing).raiseload(Drawing.revisions),
                joinedload(DrawingRevision.drawing).raiseload(Drawing.documents),
                joinedload(DrawingRevision.drawing).joinedload(Drawing.sales_order).raiseload(SalesOrder.items),
                joinedload(DrawingRevision.drawing).joinedload(Drawing.sales_order).raiseload(SalesOrder.customer),
            )
            .where(DrawingRevision.id == revision_id)
        )
        revision = rev_res.unique().scalar_one_or_none()
        if not revision:
            raise NotFoundError("Revision not found")

        drawing = revision.drawing
        if not drawing:
            raise NotFoundError("Drawing not found")

        sales_order = drawing.sales_order

        # 2. In-memory idempotency check from pre-loaded revision.approvals (0 ms DB query)
        now = datetime.now(timezone.utc)
        approvals_list = revision.approvals or []
        latest = max(approvals_list, key=lambda a: a.approved_at) if approvals_list else None
        if latest is not None:
            if drawing.status == "Approved" and data.action in ("APPROVED", "Approved"):
                logger.info("approval_idempotent_hit", revision_id=revision_id, drawing_id=drawing.id)
                return latest
            window_start = now - timedelta(seconds=60)
            if (
                latest.action == data.action
                and latest.approved_by == user_id
                and latest.approved_at is not None
                and latest.approved_at >= window_start
                and (latest.comments == data.comments
                     or (not latest.comments and not data.comments))
            ):
                logger.info("approval_dup_hit", revision_id=revision_id)
                return latest

        t_read_ms = round((time.perf_counter() - t0) * 1000, 1)

        approval = DrawingApproval(
            id=str(uuid4()),
            revision_id=revision.id,
            action=data.action,
            comments=data.comments,
            approved_by=user_id,
            approved_at=now,
            created_by=user_id,
        )
        self.db.add(approval)

        if drawing:
            # 1. Module 11 Cycle Time Tracking
            start_time = revision.uploaded_at or drawing.created_at or now
            if start_time.tzinfo is None:
                start_time = start_time.replace(tzinfo=timezone.utc)
            now_utc = now if now.tzinfo is not None else now.replace(tzinfo=timezone.utc)
            duration_hours = max(0.1, round((now_utc - start_time).total_seconds() / 3600.0, 2))

            # ── Sequential lightweight reads (AsyncSession is NOT concurrency-safe,
            # so asyncio.gather on one session corrupts the connection — keep sequential).
            # Still much faster than before: indexed COUNTs, PK lookups, no eager graphs.
            cycle_count = None
            # NOTE: sales_order is already loaded above via joinedload together
            # with revision+drawing (single round trip). Do NOT reset it here —
            # the APPROVED branch needs it for the DESIGN_APPROVED transition,
            # BOM number/title and priority.
            bom_dept = None
            existing_bom_task_id = None
            existing_bom_hdr = None
            rev_count = 0

            if data.action in ("APPROVED", "Approved"):
                bom_dept = await self._get_bom_dept_cached()
                if drawing.sales_order_id:
                    combo_q = select(
                        func.count(DrawingRevisionCycle.id),
                        select(Task.id)
                        .where(
                            Task.sales_order_id == drawing.sales_order_id,
                            Task.task_type == TaskType.BOM,
                            Task.status != TaskStatus.COMPLETED,
                        )
                        .limit(1)
                        .scalar_subquery(),
                        select(BOMHeader.id)
                        .where(BOMHeader.sales_order_id == drawing.sales_order_id)
                        .limit(1)
                        .scalar_subquery(),
                    ).where(DrawingRevisionCycle.drawing_id == drawing.id)
                    combo_res = await self.db.execute(combo_q)
                    row = combo_res.first()
                    cycle_count = int(row[0] or 0) + 1 if row else 1
                    existing_bom_task_id = row[1] if row else None
                    existing_bom_hdr_id = row[2] if row else None
                else:
                    cc_res = await self.db.execute(
                        select(func.count(DrawingRevisionCycle.id)).where(
                            DrawingRevisionCycle.drawing_id == drawing.id
                        )
                    )
                    cycle_count = int(cc_res.scalar_one() or 0) + 1
                    existing_bom_task_id = None
                    existing_bom_hdr_id = None
            elif data.action in ("REVISION_REQUIRED", "Revision Required"):
                combo_res = await self.db.execute(
                    select(
                        func.count(DrawingRevisionCycle.id),
                        select(func.count(DrawingRevision.id))
                        .where(DrawingRevision.drawing_id == drawing.id)
                        .scalar_subquery(),
                    ).where(DrawingRevisionCycle.drawing_id == drawing.id)
                )
                c_row = combo_res.first()
                cycle_count = int(c_row[0] or 0) + 1 if c_row else 1
                rev_count = int(c_row[1] or 0) if c_row else 0

            if cycle_count is not None:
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

            if data.action in ("APPROVED", "Approved"):
                drawing.status = "Approved"
                drawing.actual_completion_date = now
                drawing.updated_by = user_id

                if drawing.sales_order_id:
                    # Bulk-complete Design tasks: 1 UPDATE instead of SELECT + ORM loop
                    await self.db.execute(
                        update(Task)
                        .where(
                            Task.sales_order_id == drawing.sales_order_id,
                            Task.task_type == TaskType.DESIGN,
                            Task.status != TaskStatus.COMPLETED,
                        )
                        .values(status=TaskStatus.COMPLETED, completed_at=now, result="APPROVED")
                    )

                    # Progress Sales Order state (already loaded, no extra query)
                    if sales_order is not None and sales_order.status in ("CONFIRMED", "IN_DESIGN"):
                        sales_order.status = "DESIGN_APPROVED"

                    allowed_days = (bom_dept.get("allowed_days") if bom_dept else None) or DEFAULT_DEPARTMENT_ALLOWED_DAYS.get("BOM", 1)
                    target_date = now + timedelta(days=allowed_days)

                    bom_task_id = existing_bom_task_id
                    if not bom_task_id:
                        new_bom_task = Task(
                            id=str(uuid4()),
                            sales_order_id=drawing.sales_order_id,
                            department_id=bom_dept.get("id") if bom_dept else None,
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

                    if not existing_bom_hdr_id:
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
                        await self.db.execute(
                            update(BOMHeader)
                            .where(BOMHeader.id == existing_bom_hdr_id)
                            .values(drawing_id=drawing.id)
                        )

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

                cur = drawing.current_revision.replace("Rev", "").strip()
                if cur.isalpha():
                    next_letter = chr(ord(cur[-1]) + 1)
                    next_rev = f"Rev {next_letter}"
                else:
                    next_rev = f"Rev {rev_count + 1}"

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

                # Bulk-update Design task back to IN_PROGRESS (no SELECT-then-mutate)
                if drawing.sales_order_id:
                    # Need allowed_days for target_date: fetch single task's allowed_days
                    t_res = await self.db.execute(
                        select(Task.id, Task.allowed_days)
                        .where(
                            Task.sales_order_id == drawing.sales_order_id,
                            Task.task_type == TaskType.DESIGN,
                        )
                        .limit(1)
                    )
                    des_row = t_res.first()
                    if des_row:
                        await self.db.execute(
                            update(Task)
                            .where(Task.id == des_row.id)
                            .values(
                                status=TaskStatus.IN_PROGRESS,
                                remarks=f"Revision Required: {data.comments or 'Comments not specified'}",
                                target_date=now + timedelta(days=(des_row.allowed_days or 2)),
                                updated_by=user_id,
                            )
                        )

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

        # Race-safe commit: concurrent double-submit par unique constraint
        # (bom_headers.sales_order_id / bom_number) toot sakta hai. 500 dene ke
        # bajay rollback karke idempotent result return karo.
        t_write0 = time.perf_counter()
        try:
            await self.db.commit()
        except IntegrityError as ie:
            logger.warning("approval_commit_conflict", revision_id=revision_id, error=str(ie))
            await self.db.rollback()
            retry_res = await self.db.execute(
                select(DrawingApproval)
                .where(DrawingApproval.revision_id == revision_id)
                .order_by(DrawingApproval.approved_at.desc())
                .limit(1)
            )
            existing = retry_res.scalar_one_or_none()
            if existing is not None:
                return existing
            raise
        total_ms = round((time.perf_counter() - t0) * 1000, 1)
        logger.info(
            "approval_completed",
            revision_id=revision_id,
            drawing_id=drawing.id if drawing else None,
            action=data.action,
            read_ms=t_read_ms,
            total_ms=total_ms,
        )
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


