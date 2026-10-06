"""
Attachments Module — API Router
"""

from typing import Optional
from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiResponse, MessageResponse
from app.core.database import get_db
from app.core.permissions import Permissions
from app.modules.attachments.schemas import AttachmentResponse
from app.modules.attachments.service import AttachmentService
from app.modules.auth.dependencies import get_current_user, require_permission
from app.modules.auth.models import User

router = APIRouter(prefix="/attachments", tags=["Attachments"])


@router.post("/upload", response_model=ApiResponse[AttachmentResponse], status_code=status.HTTP_201_CREATED)
async def upload_attachment(
    entity_type: str = Form(...),
    entity_id: str = Form(...),
    description: Optional[str] = Form(None),
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = AttachmentService(db)
    att = await service.save_file(
        entity_type=entity_type,
        entity_id=entity_id,
        file=file,
        user_id=current_user.id,
        description=description,
    )
    return ApiResponse(data=AttachmentResponse.model_validate(att), message="File uploaded successfully")


@router.get("", response_model=ApiResponse[list[AttachmentResponse]])
async def list_attachments(
    entity_type: str = Query(...),
    entity_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = AttachmentService(db)
    items = await service.list_attachments(entity_type, entity_id)
    return ApiResponse(data=[AttachmentResponse.model_validate(a) for a in items])


@router.get("/{att_id}/download")
async def download_attachment(
    att_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = AttachmentService(db)
    att = await service.get_attachment(att_id)
    return FileResponse(
        path=att.file_path,
        filename=att.original_file_name,
        media_type=att.content_type,
    )


@router.delete("/{att_id}", response_model=ApiResponse[MessageResponse])
async def delete_attachment(
    att_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = AttachmentService(db)
    await service.delete_attachment(att_id)
    return ApiResponse(data=MessageResponse(message="Attachment deleted"))
