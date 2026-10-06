"""
Attachments Module — Pydantic Schemas
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class AttachmentResponse(BaseModel):
    id: str
    entity_type: str
    entity_id: str
    file_name: str
    original_file_name: str
    file_path: str
    content_type: str
    file_size: int
    uploaded_by: str
    uploaded_at: datetime
    description: Optional[str] = None

    class Config:
        from_attributes = True
