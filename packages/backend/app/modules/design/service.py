"""
Design Module — Service Layer
"""

from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictError, NotFoundError
from app.modules.design.models import DesignDocument, Drawing, DrawingApproval, DrawingRevision
from app.modules.design.repository import DesignRepository
from app.modules.design.schemas import (
    DesignDocumentCreate,
    DrawingApprovalRequest,
    DrawingCreate,
    DrawingRevisionCreate,
    DrawingUpdate,
)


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

        # Update drawing status
        if revision.drawing:
            if data.action in ("APPROVED", "Approved"):
                revision.drawing.status = "Approved"
            elif data.action in ("REVISION_REQUIRED", "Revision Required"):
                revision.drawing.status = "Revision Required"
            else:
                revision.drawing.status = data.action
            revision.drawing.updated_by = user_id

        await self.db.commit()
        return approval
