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

# In-memory user cache to eliminate multi-second database roundtrips on every request
_USER_CACHE: dict[str, tuple[User, float]] = {}
USER_CACHE_TTL = 60.0  # 60 seconds


def invalidate_user_cache(user_id: Optional[str] = None) -> None:
    """Invalidate cached user entries when roles or permissions change."""
    if user_id:
        _USER_CACHE.pop(user_id, None)
    else:
        _USER_CACHE.clear()


def _detach_user_graph(db: AsyncSession, user: User) -> None:
    """Expunge the user and every reachable related object from the session.

    `Session.expunge` does not cascade, so each related object must be
    expunged explicitly. All of them are loaded by `UserRepository.get_by_id`
    (selectin chain) and warmed by the caller before this runs.
    """
    seen: set[int] = set()

    def _expunge(obj: object) -> None:
        if obj is None or id(obj) in seen:
            return
        seen.add(id(obj))
        try:
            db.expunge(obj)
        except Exception:
            # Already detached or transient — nothing to do.
            pass

    _expunge(user)
    try:
        roles = user.roles or []
    except Exception:
        roles = []
    for ur in roles:
        _expunge(ur)
        role = getattr(ur, "role", None)
        if role is not None:
            _expunge(role)
            try:
                rps = role.role_permissions or []
            except Exception:
                rps = []
            for rp in rps:
                _expunge(rp)
                _expunge(getattr(rp, "permission", None))
    try:
        if user.department is not None:
            _expunge(user.department)
    except Exception:
        pass


async def get_current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    Extract and validate JWT from Authorization header.
    Returns the authenticated User with roles and permissions loaded.
    Uses in-memory TTL caching to avoid repeated remote WAN database queries.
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

    # Check cache first (0.0001s response time)
    now = time.time()
    cached = _USER_CACHE.get(user_id)
    if cached and (now - cached[1] < USER_CACHE_TTL):
        try:
            user = await db.merge(cached[0], load=False)
            request.state.user = user
            return user
        except Exception:
            _USER_CACHE.pop(user_id, None)

    user_repo = UserRepository(db)
    user = await user_repo.get_by_id(user_id)
    if not user:
        raise AuthenticationError(message="User not found")
    if not user.is_active:
        raise AuthenticationError(message="Account is deactivated")

    # Warm every attribute/relationship the request cycle touches, then detach
    # the WHOLE reachable graph BEFORE caching. Request-end session
    # close/rollback expires every object bound to that session — caching a
    # bound instance poisoned the cache and every later cache hit crashed
    # with DetachedInstanceError (random 500s on approvals etc.). Expunging
    # only the User is NOT enough: roles/role/permissions/department left
    # behind still expire on rollback and crash on next touch. A fully
    # detached snapshot can never expire, so cache hits stay safe.
    _ = user.permission_set
    _ = user.full_name
    if user.department is not None:
        _ = user.department.name
    _detach_user_graph(db, user)

    # Store in cache
    _USER_CACHE[user_id] = (user, now)

    # Store user on request state for middleware/logging
    request.state.user = user
    return user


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
