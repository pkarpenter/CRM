"""
Design Module — Service Layer
"""

from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictError, NotFoundError
from app.modules.design.models import Drawing, DrawingApproval, DrawingRevision
from app.modules.design.repository import DesignRepository
from app.modules.design.schemas import (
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
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[Drawing], int]:
        offset = (page - 1) * page_size
        return await self.repo.list_drawings(sales_order_id, offset, page_size)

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
            current_revision="A",
            status="PENDING",
            created_by=user_id,
        )
        await self.repo.create_drawing(drawing)

        # Create Rev A
        rev = DrawingRevision(
            id=str(uuid4()),
            drawing_id=drawing.id,
            revision_number="A",
            file_path=data.initial_file_path,
            file_name=data.initial_file_name,
            notes=data.notes,
            uploaded_by=user_id,
            uploaded_at=now,
            created_by=user_id,
        )
        await self.repo.create_revision(rev)

        await self.db.commit()
        return await self.get_drawing(drawing.id)

    async def add_revision(self, drawing_id: str, data: DrawingRevisionCreate, user_id: str) -> DrawingRevision:
        drawing = await self.get_drawing(drawing_id)

        # Compute next revision letter: A -> B -> C -> ...
        next_rev_char = chr(ord(drawing.current_revision) + 1) if drawing.current_revision.isalpha() else f"R{len(drawing.revisions) + 1}"
        drawing.current_revision = next_rev_char
        drawing.status = "PENDING"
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
            if data.action == "APPROVED":
                revision.drawing.status = "APPROVED"
            else:
                revision.drawing.status = "REVISION_REQUIRED"
            revision.drawing.updated_by = user_id

        await self.db.commit()
        return approval
