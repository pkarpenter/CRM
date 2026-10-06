"""
Attachments Module — Repository Layer
"""

from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.attachments.models import Attachment


class AttachmentRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, att: Attachment) -> Attachment:
        self.db.add(att)
        await self.db.flush()
        return att

    async def get_by_id(self, att_id: str) -> Optional[Attachment]:
        result = await self.db.execute(select(Attachment).where(Attachment.id == att_id))
        return result.scalar_one_or_none()

    async def list_for_entity(self, entity_type: str, entity_id: str) -> list[Attachment]:
        result = await self.db.execute(
            select(Attachment)
            .where(Attachment.entity_type == entity_type, Attachment.entity_id == entity_id)
            .order_by(Attachment.uploaded_at.desc())
        )
        return list(result.scalars().all())

    async def delete(self, att: Attachment) -> None:
        await self.db.delete(att)
        await self.db.flush()
