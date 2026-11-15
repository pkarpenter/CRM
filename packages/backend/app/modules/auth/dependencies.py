"""
Auth Module — API Dependencies

FastAPI dependencies for authentication and authorization.
"""

from typing import Optional

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.exceptions import AuthenticationError, PermissionDeniedError
from app.core.security import decode_token, verify_token_type
from app.modules.auth.models import User
from app.modules.auth.repository import UserRepository

import time
bearer_scheme = HTTPBearer(auto_error=False)


class CachedRole:
    def __init__(self, id: str, name: str, display_name: str):
        self.id = id
        self.name = name
        self.display_name = display_name


class CachedUserRole:
    def __init__(self, role: CachedRole):
        self.role = role


class CachedDepartment:
    def __init__(self, id: str, name: str, display_name: str):
        self.id = id
        self.name = name
        self.display_name = display_name


class UserSnapshot:
    """Detached, in-memory representation of authenticated user with zero database attachment."""

    def __init__(self, user: User):
        self.id = str(user.id)
        self.email = user.email
        self.first_name = user.first_name or ""
        self.last_name = user.last_name or ""
        self.phone = user.phone
        self.avatar_url = user.avatar_url
        self.department_id = user.department_id
        if user.department:
            self.department = CachedDepartment(
                id=str(user.department.id),
                name=user.department.name,
                display_name=user.department.display_name,
            )
        else:
            self.department = None
        self.is_active = user.is_active
        self.is_superadmin = user.is_superadmin

        self.roles = []
        for ur in (user.roles or []):
            if ur.role:
                self.roles.append(
                    CachedUserRole(
                        CachedRole(
                            id=str(ur.role.id),
                            name=ur.role.name,
                            display_name=ur.role.display_name or ur.role.name,
                        )
                    )
                )

        self.permission_set = set(user.permission_set) if hasattr(user, "permission_set") else set()
        self.timezone = getattr(user, "timezone", "Asia/Kolkata") or "Asia/Kolkata"
        self.theme_mode = getattr(user, "theme_mode", "system") or "system"
        self.theme_accent = getattr(user, "theme_accent", "blue") or "blue"
        self.date_format = getattr(user, "date_format", "DD/MM/YYYY") or "DD/MM/YYYY"
        self.language = getattr(user, "language", "en") or "en"
        self.last_login_at = user.last_login_at
        self.created_at = user.created_at
        self.updated_at = user.updated_at

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}".strip()

    def has_permission(self, permission: str) -> bool:
        if self.is_superadmin:
            return True
        return permission in self.permission_set

    def has_any_permission(self, permissions: list[str]) -> bool:
        if self.is_superadmin:
            return True
        return bool(self.permission_set & set(permissions))


# In-memory snapshot cache (ultra-fast, zero session attachment)
_USER_CACHE: dict[str, tuple[UserSnapshot, float]] = {}
USER_CACHE_TTL = 3600.0  # 1 hour


def invalidate_user_cache(user_id: Optional[str] = None) -> None:
    """Invalidate cached user entries when roles or permissions change."""
    if user_id:
        _USER_CACHE.pop(user_id, None)
    else:
        _USER_CACHE.clear()


async def get_current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> UserSnapshot:
    """
    Extract and validate JWT from Authorization header.
    Returns the authenticated UserSnapshot with roles and permissions loaded in memory (<0.1ms).
    """
    if not credentials:
        raise AuthenticationError(message="Not authenticated")

    try:
        payload = decode_token(credentials.credentials)
        if not verify_token_type(payload, "access"):
            raise AuthenticationError(message="Invalid token type")
        user_id = payload.get("sub")
        if not user_id:
            raise AuthenticationError(message="Invalid token payload")
    except JWTError:
        raise AuthenticationError(message="Invalid or expired token")

    # Fast in-memory check (<0.1ms response time)
    now = time.time()
    cached = _USER_CACHE.get(user_id)
    if cached and (now - cached[1] < USER_CACHE_TTL):
        request.state.user = cached[0]
        return cached[0]

    user_repo = UserRepository(db)
    user = await user_repo.get_by_id(user_id)
    if not user:
        raise AuthenticationError(message="User not found")
    if not user.is_active:
        raise AuthenticationError(message="Account is deactivated")

    # Warm permissions and create immutable snapshot
    _ = user.permission_set
    snapshot = UserSnapshot(user)
    _USER_CACHE[user_id] = (snapshot, now)

    request.state.user = snapshot
    return snapshot


async def get_optional_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    """Optional authentication — returns None if not authenticated."""
    if not credentials:
        return None
    try:
        return await get_current_user(request, credentials, db)
    except Exception:
        return None


class PermissionChecker:
    """
    Dependency factory for permission-based authorization.

    Usage:
        @router.get("/", dependencies=[Depends(PermissionChecker("sales_order:read"))])
    """

    def __init__(self, *permissions: str):
        self.required_permissions = list(permissions)

    async def __call__(self, user: User = Depends(get_current_user)) -> User:
        if user.is_superadmin:
            return user

        if not user.has_any_permission(self.required_permissions):
            raise PermissionDeniedError(
                message="You do not have permission to perform this action",
                details={"required": self.required_permissions},
            )
        return user


def require_permissions(*permissions: str):
    """Shortcut dependency for checking permissions."""
    return Depends(PermissionChecker(*permissions))


def require_permission(*permissions: str) -> PermissionChecker:
    """Returns a callable PermissionChecker instance for use with Depends(require_permission(...))."""
    return PermissionChecker(*permissions)


def require_superadmin(user: User = Depends(get_current_user)) -> User:
    """Require superadmin access."""
    if not user.is_superadmin:
        raise PermissionDeniedError(message="Superadmin access required")
    return user
