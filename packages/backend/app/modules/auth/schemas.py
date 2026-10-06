"""
Auth Module — Pydantic Schemas

Request/response schemas for authentication, users, roles, and permissions.
"""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field, field_validator


# ─── Auth ─────────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=6, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        if not any(c.isupper() for c in v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not any(c.isdigit() for c in v):
            raise ValueError("Password must contain at least one digit")
        return v


# ─── Users ────────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    department_id: Optional[str] = None
    role_ids: list[str] = []
    is_active: bool = True


class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, min_length=1, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    department_id: Optional[str] = None
    is_active: Optional[bool] = None
    role_ids: Optional[list[str]] = None


class UserProfileUpdate(BaseModel):
    first_name: Optional[str] = Field(None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, min_length=1, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    timezone: Optional[str] = None
    theme_mode: Optional[str] = Field(None, pattern="^(light|dark|system)$")
    theme_accent: Optional[str] = Field(
        None, pattern="^(blue|indigo|emerald|purple|rose|amber|slate)$"
    )
    date_format: Optional[str] = None
    language: Optional[str] = None


class UserResponse(BaseModel):
    id: str
    email: str
    first_name: str
    last_name: str
    full_name: str
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    department_id: Optional[str] = None
    department_name: Optional[str] = None
    is_active: bool
    is_superadmin: bool
    roles: list["RoleBriefResponse"] = []
    permissions: list[str] = []
    timezone: str
    theme_mode: str
    theme_accent: str
    date_format: str
    language: str
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class UserBriefResponse(BaseModel):
    """Minimal user info for references in other entities."""
    id: str
    email: str
    first_name: str
    last_name: str
    full_name: str

    class Config:
        from_attributes = True


# ─── Roles ────────────────────────────────────────────────────────────────────

class RoleCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    display_name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    permission_ids: list[str] = []


class RoleUpdate(BaseModel):
    display_name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    permission_ids: Optional[list[str]] = None


class RoleResponse(BaseModel):
    id: str
    name: str
    display_name: str
    description: Optional[str] = None
    is_system: bool
    permissions: list["PermissionResponse"] = []
    created_at: datetime

    class Config:
        from_attributes = True


class RoleBriefResponse(BaseModel):
    id: str
    name: str
    display_name: str

    class Config:
        from_attributes = True


# ─── Permissions ──────────────────────────────────────────────────────────────

class PermissionResponse(BaseModel):
    id: str
    code: str
    display_name: str
    module: str
    description: Optional[str] = None

    class Config:
        from_attributes = True


# ─── Department ───────────────────────────────────────────────────────────────

class DepartmentCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    display_name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    head_user_id: Optional[str] = None
    allowed_days: int = Field(default=2, ge=1, le=365)


class DepartmentUpdate(BaseModel):
    display_name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    head_user_id: Optional[str] = None
    allowed_days: Optional[int] = Field(None, ge=1, le=365)
    is_active: Optional[bool] = None


class DepartmentResponse(BaseModel):
    id: str
    name: str
    display_name: str
    description: Optional[str] = None
    head_user_id: Optional[str] = None
    allowed_days: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True
