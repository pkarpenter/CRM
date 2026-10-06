"""
Dispatch Module — Repository Layer
"""

from typing import Optional
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.dispatch.models import Dispatch, DispatchDocument


class DispatchRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_dispatch(self, dispatch: Dispatch) -> Dispatch:
        self.db.add(dispatch)
        await self.db.flush()
        return dispatch

    async def get_dispatch(self, dispatch_id: str) -> Optional[Dispatch]:
        result = await self.db.execute(
            select(Dispatch)
            .options(selectinload(Dispatch.documents))
            .where(Dispatch.id == dispatch_id, Dispatch.is_deleted.is_(False))
        )
        return result.scalar_one_or_none()

    async def list_dispatches(
        self,
        sales_order_id: Optional[str] = None,
        status: Optional[str] = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[Dispatch], int]:
        query = select(Dispatch).where(Dispatch.is_deleted.is_(False))
        if sales_order_id:
            query = query.where(Dispatch.sales_order_id == sales_order_id)
        if status:
            query = query.where(Dispatch.status == status)

        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        result = await self.db.execute(
            query.options(selectinload(Dispatch.documents))
            .order_by(Dispatch.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(result.scalars().all()), total

    async def add_document(self, doc: DispatchDocument) -> DispatchDocument:
        self.db.add(doc)
        await self.db.flush()
        return doc
