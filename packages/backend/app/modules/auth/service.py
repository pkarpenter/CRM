"""
Auth Module — Service Layer

Business logic for authentication, user management, and RBAC.
"""

import hashlib
from datetime import datetime, timedelta, timezone
from typing import Optional
from uuid import uuid4

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.exceptions import (
    AuthenticationError,
    ConflictError,
    NotFoundError,
    PermissionDeniedError,
    ValidationError,
)
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
    verify_token_type,
)
from app.modules.auth.models import (
    Department,
    PermissionModel,
    RefreshToken,
    Role,
    User,
    UserRole,
)
from app.modules.auth.repository import (
    DepartmentRepository,
    PermissionRepository,
    RefreshTokenRepository,
    RoleRepository,
    UserRepository,
)
from app.modules.auth.schemas import (
    LoginRequest,
    TokenResponse,
    UserCreate,
    UserUpdate,
    UserProfileUpdate,
    ChangePasswordRequest,
)

settings = get_settings()


class AuthService:
    """Authentication and authorization business logic."""

    def __init__(self, db: AsyncSession):
        self.db = db
        self.user_repo = UserRepository(db)
        self.token_repo = RefreshTokenRepository(db)

    async def login(self, data: LoginRequest, user_agent: str = "", ip_address: str = "") -> TokenResponse:
        """Authenticate user and return access + refresh tokens."""
        user = await self.user_repo.get_by_email(data.email)
        if not user or not verify_password(data.password, user.password_hash):
            raise AuthenticationError(message="Invalid email or password")

        if not user.is_active:
            raise AuthenticationError(message="Account is deactivated")

        if user.is_deleted:
            raise AuthenticationError(message="Account not found")

        # Create tokens
        token_data = {"sub": user.id, "email": user.email}
        access_token = create_access_token(token_data)
        refresh_token = create_refresh_token(token_data)

        # Store refresh token hash
        token_hash = hashlib.sha256(refresh_token.encode()).hexdigest()
        await self.token_repo.create(
            RefreshToken(
                id=str(uuid4()),
                user_id=user.id,
                token_hash=token_hash,
                expires_at=datetime.now(timezone.utc) + timedelta(days=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS),
                user_agent=user_agent,
                ip_address=ip_address,
            )
        )

        # Update last login
        await self.user_repo.update_last_login(user.id)
        await self.db.commit()

        try:
            from app.modules.auth.dependencies import _USER_CACHE, UserSnapshot
            import time
            _USER_CACHE[user.id] = (UserSnapshot(user), time.time())
        except Exception:
            pass

        return TokenResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            expires_in=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        )

    async def refresh(self, refresh_token_str: str) -> TokenResponse:
        """Issue new tokens using a refresh token (rotation)."""
        try:
            payload = decode_token(refresh_token_str)
            if not verify_token_type(payload, "refresh"):
                raise AuthenticationError(message="Invalid token type")
        except Exception:
            raise AuthenticationError(message="Invalid refresh token")

        token_hash = hashlib.sha256(refresh_token_str.encode()).hexdigest()
        stored_token = await self.token_repo.get_by_hash(token_hash)
        if not stored_token:
            raise AuthenticationError(message="Refresh token not found or already revoked")

        if stored_token.expires_at < datetime.now(timezone.utc):
            raise AuthenticationError(message="Refresh token expired")

        # Revoke old token
        await self.token_repo.revoke(stored_token)

        # Get user
        user = await self.user_repo.get_by_id(payload["sub"])
        if not user or not user.is_active:
            raise AuthenticationError(message="User not found or inactive")

        # Create new tokens
        token_data = {"sub": user.id, "email": user.email}
        new_access = create_access_token(token_data)
        new_refresh = create_refresh_token(token_data)

        new_token_hash = hashlib.sha256(new_refresh.encode()).hexdigest()
        await self.token_repo.create(
            RefreshToken(
                id=str(uuid4()),
                user_id=user.id,
                token_hash=new_token_hash,
                expires_at=datetime.now(timezone.utc) + timedelta(days=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS),
            )
        )
        await self.db.commit()

        return TokenResponse(
            access_token=new_access,
            refresh_token=new_refresh,
            expires_in=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        )

    async def logout(self, refresh_token_str: str) -> None:
        """Revoke a refresh token."""
        token_hash = hashlib.sha256(refresh_token_str.encode()).hexdigest()
        stored_token = await self.token_repo.get_by_hash(token_hash)
        if stored_token:
            await self.token_repo.revoke(stored_token)
            await self.db.commit()


class UserService:
    """User management business logic."""

    def __init__(self, db: AsyncSession):
        self.db = db
        self.user_repo = UserRepository(db)
        self.role_repo = RoleRepository(db)

    async def create_user(self, data: UserCreate, created_by: str) -> User:
        """Create a new user."""
        # Check email uniqueness
        existing = await self.user_repo.get_by_email(data.email)
        if existing:
            raise ConflictError(message=f"Email {data.email} is already registered")

        user = User(
            id=str(uuid4()),
            email=data.email.lower().strip(),
            password_hash=hash_password(data.password),
            first_name=data.first_name,
            last_name=data.last_name,
            phone=data.phone,
            department_id=data.department_id,
            is_active=data.is_active,
            created_by=created_by,
        )
        await self.user_repo.create(user)

        if data.role_ids:
            await self.user_repo.set_user_roles(user.id, data.role_ids)

        await self.db.commit()

        # Reload with relationships
        return await self.user_repo.get_by_id(user.id)

    async def update_user(self, user_id: str, data: UserUpdate, updated_by: str) -> User:
        """Update a user's information."""
        user = await self.user_repo.get_by_id(user_id)
        if not user:
            raise NotFoundError(message="User not found")

        if data.first_name is not None:
            user.first_name = data.first_name
        if data.last_name is not None:
            user.last_name = data.last_name
        if data.phone is not None:
            user.phone = data.phone
        if data.department_id is not None:
            user.department_id = data.department_id
        if data.is_active is not None:
            user.is_active = data.is_active
        user.updated_by = updated_by

        if data.role_ids is not None:
            await self.user_repo.set_user_roles(user.id, data.role_ids)

        await self.db.commit()
        return await self.user_repo.get_by_id(user.id)

    async def update_profile(self, user_id: str, data: UserProfileUpdate) -> User:
        """Update own profile settings."""
        user = await self.user_repo.get_by_id(user_id)
        if not user:
            raise NotFoundError(message="User not found")

        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(user, field, value)

        await self.db.commit()
        return await self.user_repo.get_by_id(user.id)

    async def change_password(self, user_id: str, data: ChangePasswordRequest) -> None:
        """Change user's password."""
        user = await self.user_repo.get_by_id(user_id)
        if not user:
            raise NotFoundError(message="User not found")

        if not verify_password(data.current_password, user.password_hash):
            raise ValidationError(message="Current password is incorrect")

        user.password_hash = hash_password(data.new_password)
        await self.db.commit()

    async def get_user(self, user_id: str) -> User:
        user = await self.user_repo.get_by_id(user_id)
        if not user:
            raise NotFoundError(message="User not found")
        return user

    async def list_users(
        self,
        page: int = 1,
        page_size: int = 20,
        search: Optional[str] = None,
        department_id: Optional[str] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[User], int]:
        offset = (page - 1) * page_size
        return await self.user_repo.list_users(
            offset=offset,
            limit=page_size,
            search=search,
            department_id=department_id,
            is_active=is_active,
        )

    async def delete_user(self, user_id: str, deleted_by: str) -> None:
        user = await self.user_repo.get_by_id(user_id)
        if not user:
            raise NotFoundError(message="User not found")
        await self.user_repo.soft_delete(user, deleted_by)
        await self.db.commit()


class RoleService:
    """Role management business logic."""

    def __init__(self, db: AsyncSession):
        self.db = db
        self.role_repo = RoleRepository(db)
        self.perm_repo = PermissionRepository(db)

    async def create_role(self, name: str, display_name: str, description: str = None, permission_ids: list[str] = None) -> Role:
        existing = await self.role_repo.get_by_name(name)
        if existing:
            raise ConflictError(message=f"Role '{name}' already exists")

        role = Role(
            id=str(uuid4()),
            name=name,
            display_name=display_name,
            description=description,
        )
        await self.role_repo.create(role)

        if permission_ids:
            await self.role_repo.set_role_permissions(role.id, permission_ids)

        await self.db.commit()
        return await self.role_repo.get_by_id(role.id)

    async def list_roles(self) -> list[Role]:
        return await self.role_repo.list_roles()

    async def get_role(self, role_id: str) -> Role:
        role = await self.role_repo.get_by_id(role_id)
        if not role:
            raise NotFoundError(message="Role not found")
        return role


class DepartmentService:
    """Department management business logic."""

    def __init__(self, db: AsyncSession):
        self.db = db
        self.dept_repo = DepartmentRepository(db)

    async def create_department(self, name: str, display_name: str, description: str = None, allowed_days: int = 2) -> Department:
        existing = await self.dept_repo.get_by_name(name)
        if existing:
            raise ConflictError(message=f"Department '{name}' already exists")

        dept = Department(
            id=str(uuid4()),
            name=name,
            display_name=display_name,
            description=description,
            allowed_days=allowed_days,
        )
        await self.dept_repo.create(dept)
        await self.db.commit()
        return dept

    async def list_departments(self, active_only: bool = True) -> list[Department]:
        return await self.dept_repo.list_all(active_only)

    async def get_department(self, dept_id: str) -> Department:
        dept = await self.dept_repo.get_by_id(dept_id)
        if not dept:
            raise NotFoundError(message="Department not found")
        return dept

    async def update_department(self, dept_id: str, **kwargs) -> Department:
        dept = await self.dept_repo.get_by_id(dept_id)
        if not dept:
            raise NotFoundError(message="Department not found")
        for key, value in kwargs.items():
            if value is not None:
                setattr(dept, key, value)
        await self.db.commit()
        return dept
