"""
Auth Module — Repository

Database access layer for users, roles, permissions, refresh tokens.
"""

from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

from sqlalchemy import select, func, and_, or_, update, delete
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.auth.models import (
    User,
    Role,
    PermissionModel,
    UserRole,
    RolePermission,
    RefreshToken,
    Department,
)


class UserRepository:
    """Data access for User entity."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, user_id: str) -> Optional[User]:
        result = await self.db.execute(
            select(User)
            .where(User.id == user_id, User.is_deleted == False)
            .options(
                selectinload(User.roles).selectinload(UserRole.role).selectinload(Role.role_permissions).selectinload(RolePermission.permission),
                selectinload(User.department),
            )
        )
        return result.scalar_one_or_none()

    async def get_by_email(self, email: str) -> Optional[User]:
        result = await self.db.execute(
            select(User)
            .where(User.email == email, User.is_deleted == False)
            .options(
                selectinload(User.roles).selectinload(UserRole.role).selectinload(Role.role_permissions).selectinload(RolePermission.permission),
                selectinload(User.department),
            )
        )
        return result.scalar_one_or_none()

    async def list_users(
        self,
        offset: int = 0,
        limit: int = 20,
        search: Optional[str] = None,
        department_id: Optional[str] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[User], int]:
        query = select(User).where(User.is_deleted == False)
        count_query = select(func.count(User.id)).where(User.is_deleted == False)

        if search:
            search_filter = or_(
                User.email.ilike(f"%{search}%"),
                User.first_name.ilike(f"%{search}%"),
                User.last_name.ilike(f"%{search}%"),
            )
            query = query.where(search_filter)
            count_query = count_query.where(search_filter)

        if department_id:
            query = query.where(User.department_id == department_id)
            count_query = count_query.where(User.department_id == department_id)

        if is_active is not None:
            query = query.where(User.is_active == is_active)
            count_query = count_query.where(User.is_active == is_active)

        total = (await self.db.execute(count_query)).scalar() or 0
        result = await self.db.execute(
            query
            .options(selectinload(User.roles).selectinload(UserRole.role), selectinload(User.department))
            .order_by(User.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(result.scalars().all()), total

    async def create(self, user: User) -> User:
        self.db.add(user)
        await self.db.flush()
        return user

    async def update(self, user: User) -> User:
        await self.db.flush()
        return user

    async def soft_delete(self, user: User, deleted_by: str) -> None:
        user.is_deleted = True
        user.deleted_at = datetime.now(timezone.utc)
        user.deleted_by = deleted_by
        await self.db.flush()

    async def update_last_login(self, user_id: str) -> None:
        await self.db.execute(
            update(User)
            .where(User.id == user_id)
            .values(last_login_at=datetime.now(timezone.utc))
        )
        await self.db.flush()

    async def set_user_roles(self, user_id: str, role_ids: list[str]) -> None:
        """Replace all roles for a user."""
        await self.db.execute(
            delete(UserRole).where(UserRole.user_id == user_id)
        )
        for role_id in role_ids:
            self.db.add(UserRole(id=str(uuid4()), user_id=user_id, role_id=role_id))
        await self.db.flush()


class RoleRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, role_id: str) -> Optional[Role]:
        result = await self.db.execute(
            select(Role)
            .where(Role.id == role_id, Role.is_deleted == False)
            .options(selectinload(Role.role_permissions).selectinload(RolePermission.permission))
        )
        return result.scalar_one_or_none()

    async def get_by_name(self, name: str) -> Optional[Role]:
        result = await self.db.execute(
            select(Role).where(Role.name == name, Role.is_deleted == False)
        )
        return result.scalar_one_or_none()

    async def list_roles(self) -> list[Role]:
        result = await self.db.execute(
            select(Role)
            .where(Role.is_deleted == False)
            .options(selectinload(Role.role_permissions).selectinload(RolePermission.permission))
            .order_by(Role.name)
        )
        return list(result.scalars().all())

    async def create(self, role: Role) -> Role:
        self.db.add(role)
        await self.db.flush()
        return role

    async def set_role_permissions(self, role_id: str, permission_ids: list[str]) -> None:
        await self.db.execute(
            delete(RolePermission).where(RolePermission.role_id == role_id)
        )
        for pid in permission_ids:
            self.db.add(RolePermission(id=str(uuid4()), role_id=role_id, permission_id=pid))
        await self.db.flush()


class PermissionRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_code(self, code: str) -> Optional[PermissionModel]:
        result = await self.db.execute(
            select(PermissionModel).where(PermissionModel.code == code)
        )
        return result.scalar_one_or_none()

    async def list_all(self) -> list[PermissionModel]:
        result = await self.db.execute(
            select(PermissionModel).order_by(PermissionModel.module, PermissionModel.code)
        )
        return list(result.scalars().all())

    async def create(self, permission: PermissionModel) -> PermissionModel:
        self.db.add(permission)
        await self.db.flush()
        return permission


class RefreshTokenRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, token: RefreshToken) -> RefreshToken:
        self.db.add(token)
        await self.db.flush()
        return token

    async def get_by_hash(self, token_hash: str) -> Optional[RefreshToken]:
        result = await self.db.execute(
            select(RefreshToken).where(
                RefreshToken.token_hash == token_hash,
                RefreshToken.is_revoked == False,
            )
        )
        return result.scalar_one_or_none()

    async def revoke(self, token: RefreshToken) -> None:
        token.is_revoked = True
        token.revoked_at = datetime.now(timezone.utc)
        await self.db.flush()

    async def revoke_all_for_user(self, user_id: str) -> None:
        await self.db.execute(
            update(RefreshToken)
            .where(RefreshToken.user_id == user_id, RefreshToken.is_revoked == False)
            .values(is_revoked=True, revoked_at=datetime.now(timezone.utc))
        )
        await self.db.flush()


class DepartmentRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, dept_id: str) -> Optional[Department]:
        result = await self.db.execute(
            select(Department).where(Department.id == dept_id, Department.is_deleted == False)
        )
        return result.scalar_one_or_none()

    async def get_by_name(self, name: str) -> Optional[Department]:
        result = await self.db.execute(
            select(Department).where(Department.name == name, Department.is_deleted == False)
        )
        return result.scalar_one_or_none()

    async def list_all(self, active_only: bool = True) -> list[Department]:
        query = select(Department).where(Department.is_deleted == False)
        if active_only:
            query = query.where(Department.is_active == True)
        result = await self.db.execute(query.order_by(Department.name))
        return list(result.scalars().all())

    async def create(self, dept: Department) -> Department:
        self.db.add(dept)
        await self.db.flush()
        return dept

    async def update(self, dept: Department) -> Department:
        await self.db.flush()
        return dept
