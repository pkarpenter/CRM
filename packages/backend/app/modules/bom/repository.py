"""
BOM Module — Repository Layer
"""

from typing import Optional
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload, selectinload

from app.modules.bom.models import BOMHeader, BOMItem
from app.modules.masters.models import Material


class BOMRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, bom_id: str) -> Optional[BOMHeader]:
        result = await self.db.execute(
            select(BOMHeader)
            .options(
                joinedload(BOMHeader.items).joinedload(BOMItem.material).joinedload(Material.category),
                joinedload(BOMHeader.items).joinedload(BOMItem.material).joinedload(Material.unit),
            )
            .where(BOMHeader.id == bom_id, BOMHeader.is_deleted.is_(False))
        )
        return result.unique().scalar_one_or_none()

    async def get_by_sales_order_id(self, sales_order_id: str) -> Optional[BOMHeader]:
        result = await self.db.execute(
            select(BOMHeader)
            .options(
                joinedload(BOMHeader.items).joinedload(BOMItem.material).joinedload(Material.category),
                joinedload(BOMHeader.items).joinedload(BOMItem.material).joinedload(Material.unit),
            )
            .where(BOMHeader.sales_order_id == sales_order_id, BOMHeader.is_deleted.is_(False))
        )
        return result.unique().scalar_one_or_none()

    async def list_boms(
        self,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[BOMHeader], int]:
        query = select(BOMHeader).where(BOMHeader.is_deleted.is_(False))
        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        result = await self.db.execute(
            query.options(selectinload(BOMHeader.items))
            .order_by(BOMHeader.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(result.scalars().all()), total

    async def create_header(self, header: BOMHeader) -> BOMHeader:
        self.db.add(header)
        await self.db.flush()
        return header

    async def add_item(self, item: BOMItem) -> BOMItem:
        self.db.add(item)
        await self.db.flush()
        return item

    async def delete_items(self, bom_id: str) -> None:
        result = await self.db.execute(select(BOMItem).where(BOMItem.bom_header_id == bom_id))
        for item in result.scalars().all():
            await self.db.delete(item)
        await self.db.flush()
