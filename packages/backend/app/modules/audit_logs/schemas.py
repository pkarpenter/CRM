"""
Audit Logs Module — Pydantic Schemas
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class AuditLogResponse(BaseModel):
    id: str
    user_id: str
    entity_type: str
    entity_id: str
    action: str
    field_name: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    timestamp: datetime
    request_id: Optional[str] = None
    ip_address: Optional[str] = None
    details: Optional[str] = None

    class Config:
        from_attributes = True
