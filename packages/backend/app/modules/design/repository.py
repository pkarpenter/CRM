"""
Design Module — Repository Layer
"""

from typing import Optional
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.design.models import DesignDocument, Drawing, DrawingApproval, DrawingRevision


class DesignRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_drawing_by_id(self, drawing_id: str) -> Optional[Drawing]:
        result = await self.db.execute(
            select(Drawing)
            .options(
                selectinload(Drawing.revisions).selectinload(DrawingRevision.approvals),
                selectinload(Drawing.documents),
                selectinload(Drawing.sales_order),
            )
            .where(Drawing.id == drawing_id)
        )
        return result.scalar_one_or_none()

    async def get_drawing_by_number(self, drawing_number: str) -> Optional[Drawing]:
        result = await self.db.execute(
            select(Drawing).where(Drawing.drawing_number == drawing_number)
        )
        return result.scalar_one_or_none()

    async def list_drawings(
        self,
        sales_order_id: Optional[str] = None,
        status: Optional[str] = None,
        search: Optional[str] = None,
        offset: int = 0,
        limit: int = 50,
    ) -> tuple[list[Drawing], int]:
        query = select(Drawing).options(
            selectinload(Drawing.revisions).selectinload(DrawingRevision.approvals),
            selectinload(Drawing.documents),
            selectinload(Drawing.sales_order),
        )
        if sales_order_id:
            query = query.where(Drawing.sales_order_id == sales_order_id)
        if status and status.upper() != "ALL":
            query = query.where(Drawing.status.ilike(status))
        if search:
            search_pattern = f"%{search}%"
            query = query.where(
                or_(
                    Drawing.drawing_number.ilike(search_pattern),
                    Drawing.title.ilike(search_pattern),
                    Drawing.customer_name.ilike(search_pattern),
                    Drawing.product_description.ilike(search_pattern),
                    Drawing.assigned_to.ilike(search_pattern),
                )
            )

        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        result = await self.db.execute(query.order_by(Drawing.created_at.desc()).offset(offset).limit(limit))
        return list(result.scalars().all()), total

    async def create_drawing(self, drawing: Drawing) -> Drawing:
        self.db.add(drawing)
        await self.db.flush()
        return drawing

    async def delete_drawing(self, drawing: Drawing) -> None:
        await self.db.delete(drawing)
        await self.db.flush()

    async def create_revision(self, revision: DrawingRevision) -> DrawingRevision:
        self.db.add(revision)
        await self.db.flush()
        return revision

    async def get_revision(self, revision_id: str) -> Optional[DrawingRevision]:
        result = await self.db.execute(
            select(DrawingRevision)
            .options(selectinload(DrawingRevision.approvals), selectinload(DrawingRevision.drawing))
            .where(DrawingRevision.id == revision_id)
        )
        return result.scalar_one_or_none()

    async def create_approval(self, approval: DrawingApproval) -> DrawingApproval:
        self.db.add(approval)
        await self.db.flush()
        return approval

    async def create_document(self, doc: DesignDocument) -> DesignDocument:
        self.db.add(doc)
        await self.db.flush()
        return doc

    async def get_document(self, doc_id: str) -> Optional[DesignDocument]:
        result = await self.db.execute(
            select(DesignDocument).where(DesignDocument.id == doc_id)
        )
        return result.scalar_one_or_none()

    async def delete_document(self, doc: DesignDocument) -> None:
        await self.db.delete(doc)
        await self.db.flush()
