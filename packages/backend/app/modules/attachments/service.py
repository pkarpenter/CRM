"""
Attachments Module — Service Layer
"""

import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
from uuid import uuid4
import aiofiles
from fastapi import UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.exceptions import NotFoundError
from app.modules.attachments.models import Attachment
from app.modules.attachments.repository import AttachmentRepository

settings = get_settings()
UPLOAD_DIR = Path("uploads")


class AttachmentService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = AttachmentRepository(db)

    async def save_file(
        self,
        entity_type: str,
        entity_id: str,
        file: UploadFile,
        user_id: str,
        description: Optional[str] = None,
    ) -> Attachment:
        UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        entity_dir = UPLOAD_DIR / entity_type
        entity_dir.mkdir(parents=True, exist_ok=True)

        file_id = str(uuid4())
        ext = Path(file.filename or "file").suffix
        storage_file_name = f"{file_id}{ext}"
        destination_path = entity_dir / storage_file_name

        content = await file.read()
        file_size = len(content)

        async with aiofiles.open(destination_path, "wb") as f:
            await f.write(content)

        att = Attachment(
            id=file_id,
            entity_type=entity_type,
            entity_id=entity_id,
            file_name=storage_file_name,
            original_file_name=file.filename or storage_file_name,
            file_path=str(destination_path),
            storage_key=str(destination_path),
            content_type=file.content_type or "application/octet-stream",
            file_size=file_size,
            uploaded_by=user_id,
            uploaded_at=datetime.now(timezone.utc),
            description=description,
            created_by=user_id,
        )
        await self.repo.create(att)
        await self.db.commit()
        return att

    async def get_attachment(self, att_id: str) -> Attachment:
        att = await self.repo.get_by_id(att_id)
        if not att:
            raise NotFoundError("Attachment not found")
        return att

    async def list_attachments(self, entity_type: str, entity_id: str) -> list[Attachment]:
        return await self.repo.list_for_entity(entity_type, entity_id)

    async def delete_attachment(self, att_id: str) -> None:
        att = await self.get_attachment(att_id)
        if os.path.exists(att.file_path):
            try:
                os.remove(att.file_path)
            except OSError:
                pass
        await self.repo.delete(att)
        await self.db.commit()
