"""
Auth Module — API Router

Endpoints for authentication, users, roles, permissions, and departments.
"""

import math
from typing import Optional

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas import ApiResponse, ApiListResponse, MessageResponse
from app.core.database import get_db
from app.modules.auth.dependencies import (
    PermissionChecker,
    get_current_user,
    require_superadmin,
    invalidate_user_cache,
)
from app.modules.auth.models import User
from app.modules.auth.schemas import (
    ChangePasswordRequest,
    DepartmentCreate,
    DepartmentResponse,
    DepartmentUpdate,
    LoginRequest,
    PermissionResponse,
    RefreshTokenRequest,
    RoleBriefResponse,
    RoleCreate,
    RoleResponse,
    TokenResponse,
    UserBriefResponse,
    UserCreate,
    UserProfileUpdate,
    UserResponse,
    UserUpdate,
)
from app.modules.auth.service import (
    AuthService,
    DepartmentService,
    RoleService,
    UserService,
)

router = APIRouter()


# ─── Authentication ───────────────────────────────────────────────────────────

@router.post("/auth/login", response_model=ApiResponse[TokenResponse], tags=["auth"])
async def login(
    data: LoginRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Authenticate user and return JWT tokens."""
    svc = AuthService(db)
    user_agent = request.headers.get("user-agent", "")
    ip_address = request.client.host if request.client else ""
    result = await svc.login(data, user_agent, ip_address)
    return ApiResponse(
        data=result,
        message="Login successful",
        request_id=getattr(request.state, "request_id", ""),
    )


@router.post("/auth/refresh", response_model=ApiResponse[TokenResponse], tags=["auth"])
async def refresh_token(
    data: RefreshTokenRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Refresh access token using refresh token."""
    svc = AuthService(db)
    result = await svc.refresh(data.refresh_token)
    return ApiResponse(
        data=result,
        message="Token refreshed",
        request_id=getattr(request.state, "request_id", ""),
    )


@router.post("/auth/logout", response_model=ApiResponse[MessageResponse], tags=["auth"])
async def logout(
    data: RefreshTokenRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Revoke refresh token."""
    svc = AuthService(db)
    await svc.logout(data.refresh_token)
    return ApiResponse(
        data=MessageResponse(message="Logged out successfully"),
        message="Logged out",
        request_id=getattr(request.state, "request_id", ""),
    )


@router.get("/auth/me", response_model=ApiResponse[UserResponse], tags=["auth"])
async def get_me(
    request: Request,
    current_user: User = Depends(get_current_user),
):
    """Get current authenticated user profile."""
    dept_name = current_user.department.display_name if current_user.department else None
    roles = [
        RoleBriefResponse(id=ur.role.id, name=ur.role.name, display_name=ur.role.display_name)
        for ur in current_user.roles if ur.role
    ]
    return ApiResponse(
        data=UserResponse(
            id=current_user.id,
            email=current_user.email,
            first_name=current_user.first_name,
            last_name=current_user.last_name,
            full_name=current_user.full_name,
            phone=current_user.phone,
            avatar_url=current_user.avatar_url,
            department_id=current_user.department_id,
            department_name=dept_name,
            is_active=current_user.is_active,
            is_superadmin=current_user.is_superadmin,
            roles=roles,
            permissions=list(current_user.permission_set),
            timezone=current_user.timezone,
            theme_mode=current_user.theme_mode,
            theme_accent=current_user.theme_accent,
            date_format=current_user.date_format,
            language=current_user.language,
            last_login_at=current_user.last_login_at,
            created_at=current_user.created_at,
            updated_at=current_user.updated_at,
        ),
        request_id=getattr(request.state, "request_id", ""),
    )


@router.patch("/auth/me", response_model=ApiResponse[UserResponse], tags=["auth"])
async def update_profile(
    data: UserProfileUpdate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update own profile settings."""
    svc = UserService(db)
    user = await svc.update_profile(current_user.id, data)
    invalidate_user_cache(current_user.id)
    dept_name = user.department.display_name if user.department else None
    roles = [
        RoleBriefResponse(id=ur.role.id, name=ur.role.name, display_name=ur.role.display_name)
        for ur in user.roles if ur.role
    ]
    return ApiResponse(
        data=UserResponse(
            id=user.id, email=user.email, first_name=user.first_name,
            last_name=user.last_name, full_name=user.full_name, phone=user.phone,
            avatar_url=user.avatar_url, department_id=user.department_id,
            department_name=dept_name, is_active=user.is_active,
            is_superadmin=user.is_superadmin, roles=roles,
            permissions=list(user.permission_set), timezone=user.timezone,
            theme_mode=user.theme_mode, theme_accent=user.theme_accent,
            date_format=user.date_format, language=user.language,
            last_login_at=user.last_login_at, created_at=user.created_at,
            updated_at=user.updated_at,
        ),
        message="Profile updated",
        request_id=getattr(request.state, "request_id", ""),
    )


@router.post("/auth/change-password", response_model=ApiResponse[MessageResponse], tags=["auth"])
async def change_password(
    data: ChangePasswordRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Change own password."""
    svc = UserService(db)
    await svc.change_password(current_user.id, data)
    return ApiResponse(
        data=MessageResponse(message="Password changed successfully"),
        message="Password changed",
        request_id=getattr(request.state, "request_id", ""),
    )


# ─── Users (Admin) ───────────────────────────────────────────────────────────

@router.get(
    "/users",
    response_model=ApiListResponse[UserResponse],
    tags=["users"],
    dependencies=[Depends(PermissionChecker("user:read"))],
)
async def list_users(
    request: Request,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: Optional[str] = None,
    department_id: Optional[str] = None,
    is_active: Optional[bool] = None,
    db: AsyncSession = Depends(get_db),
):
    """List all users (admin)."""
    svc = UserService(db)
    users, total = await svc.list_users(page, page_size, search, department_id, is_active)
    total_pages = math.ceil(total / page_size) if total > 0 else 1

    user_responses = []
    for u in users:
        dept_name = u.department.display_name if u.department else None
        roles = [
            RoleBriefResponse(id=ur.role.id, name=ur.role.name, display_name=ur.role.display_name)
            for ur in u.roles if ur.role
        ]
        user_responses.append(
            UserResponse(
                id=u.id, email=u.email, first_name=u.first_name,
                last_name=u.last_name, full_name=u.full_name, phone=u.phone,
                avatar_url=u.avatar_url, department_id=u.department_id,
                department_name=dept_name, is_active=u.is_active,
                is_superadmin=u.is_superadmin, roles=roles,
                permissions=[], timezone=u.timezone,
                theme_mode=u.theme_mode, theme_accent=u.theme_accent,
                date_format=u.date_format, language=u.language,
                last_login_at=u.last_login_at, created_at=u.created_at,
                updated_at=u.updated_at,
            )
        )

    return ApiListResponse(
        data=user_responses,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        request_id=getattr(request.state, "request_id", ""),
    )


@router.post(
    "/users",
    response_model=ApiResponse[UserResponse],
    tags=["users"],
    dependencies=[Depends(PermissionChecker("user:create"))],
    status_code=201,
)
async def create_user(
    data: UserCreate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new user (admin)."""
    svc = UserService(db)
    user = await svc.create_user(data, current_user.id)
    dept_name = user.department.display_name if user.department else None
    roles = [
        RoleBriefResponse(id=ur.role.id, name=ur.role.name, display_name=ur.role.display_name)
        for ur in user.roles if ur.role
    ]
    return ApiResponse(
        data=UserResponse(
            id=user.id, email=user.email, first_name=user.first_name,
            last_name=user.last_name, full_name=user.full_name, phone=user.phone,
            avatar_url=user.avatar_url, department_id=user.department_id,
            department_name=dept_name, is_active=user.is_active,
            is_superadmin=user.is_superadmin, roles=roles,
            permissions=list(user.permission_set), timezone=user.timezone,
            theme_mode=user.theme_mode, theme_accent=user.theme_accent,
            date_format=user.date_format, language=user.language,
            last_login_at=user.last_login_at, created_at=user.created_at,
            updated_at=user.updated_at,
        ),
        message="User created successfully",
        request_id=getattr(request.state, "request_id", ""),
    )


@router.get(
    "/users/{user_id}",
    response_model=ApiResponse[UserResponse],
    tags=["users"],
    dependencies=[Depends(PermissionChecker("user:read"))],
)
async def get_user(
    user_id: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Get user by ID (admin)."""
    svc = UserService(db)
    user = await svc.get_user(user_id)
    dept_name = user.department.display_name if user.department else None
    roles = [
        RoleBriefResponse(id=ur.role.id, name=ur.role.name, display_name=ur.role.display_name)
        for ur in user.roles if ur.role
    ]
    return ApiResponse(
        data=UserResponse(
            id=user.id, email=user.email, first_name=user.first_name,
            last_name=user.last_name, full_name=user.full_name, phone=user.phone,
            avatar_url=user.avatar_url, department_id=user.department_id,
            department_name=dept_name, is_active=user.is_active,
            is_superadmin=user.is_superadmin, roles=roles,
            permissions=list(user.permission_set), timezone=user.timezone,
            theme_mode=user.theme_mode, theme_accent=user.theme_accent,
            date_format=user.date_format, language=user.language,
            last_login_at=user.last_login_at, created_at=user.created_at,
            updated_at=user.updated_at,
        ),
        request_id=getattr(request.state, "request_id", ""),
    )


@router.patch(
    "/users/{user_id}",
    response_model=ApiResponse[UserResponse],
    tags=["users"],
    dependencies=[Depends(PermissionChecker("user:update"))],
)
async def update_user(
    user_id: str,
    data: UserUpdate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update user (admin)."""
    svc = UserService(db)
    user = await svc.update_user(user_id, data, current_user.id)
    dept_name = user.department.display_name if user.department else None
    roles = [
        RoleBriefResponse(id=ur.role.id, name=ur.role.name, display_name=ur.role.display_name)
        for ur in user.roles if ur.role
    ]
    return ApiResponse(
        data=UserResponse(
            id=user.id, email=user.email, first_name=user.first_name,
            last_name=user.last_name, full_name=user.full_name, phone=user.phone,
            avatar_url=user.avatar_url, department_id=user.department_id,
            department_name=dept_name, is_active=user.is_active,
            is_superadmin=user.is_superadmin, roles=roles,
            permissions=list(user.permission_set), timezone=user.timezone,
            theme_mode=user.theme_mode, theme_accent=user.theme_accent,
            date_format=user.date_format, language=user.language,
            last_login_at=user.last_login_at, created_at=user.created_at,
            updated_at=user.updated_at,
        ),
        message="User updated successfully",
        request_id=getattr(request.state, "request_id", ""),
    )


@router.delete(
    "/users/{user_id}",
    response_model=ApiResponse[MessageResponse],
    tags=["users"],
    dependencies=[Depends(PermissionChecker("user:delete"))],
)
async def delete_user(
    user_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Soft-delete a user (admin)."""
    svc = UserService(db)
    await svc.delete_user(user_id, current_user.id)
    return ApiResponse(
        data=MessageResponse(message="User deleted"),
        message="User deleted",
        request_id=getattr(request.state, "request_id", ""),
    )


# ─── Roles ────────────────────────────────────────────────────────────────────

@router.get(
    "/roles",
    response_model=ApiResponse[list[RoleResponse]],
    tags=["roles"],
    dependencies=[Depends(PermissionChecker("role:read"))],
)
async def list_roles(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """List all roles."""
    svc = RoleService(db)
    roles = await svc.list_roles()
    role_responses = []
    for r in roles:
        perms = [
            PermissionResponse(
                id=rp.permission.id, code=rp.permission.code,
                display_name=rp.permission.display_name, module=rp.permission.module,
                description=rp.permission.description,
            )
            for rp in r.role_permissions if rp.permission
        ]
        role_responses.append(
            RoleResponse(
                id=r.id, name=r.name, display_name=r.display_name,
                description=r.description, is_system=r.is_system,
                permissions=perms, created_at=r.created_at,
            )
        )
    return ApiResponse(
        data=role_responses,
        request_id=getattr(request.state, "request_id", ""),
    )


@router.post(
    "/roles",
    response_model=ApiResponse[RoleResponse],
    tags=["roles"],
    dependencies=[Depends(PermissionChecker("role:create"))],
    status_code=201,
)
async def create_role(
    data: RoleCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Create a new role."""
    svc = RoleService(db)
    role = await svc.create_role(data.name, data.display_name, data.description, data.permission_ids)
    perms = [
        PermissionResponse(
            id=rp.permission.id, code=rp.permission.code,
            display_name=rp.permission.display_name, module=rp.permission.module,
        )
        for rp in role.role_permissions if rp.permission
    ]
    return ApiResponse(
        data=RoleResponse(
            id=role.id, name=role.name, display_name=role.display_name,
            description=role.description, is_system=role.is_system,
            permissions=perms, created_at=role.created_at,
        ),
        message="Role created",
        request_id=getattr(request.state, "request_id", ""),
    )


# ─── Permissions ──────────────────────────────────────────────────────────────

@router.get(
    "/permissions",
    response_model=ApiResponse[list[PermissionResponse]],
    tags=["permissions"],
    dependencies=[Depends(PermissionChecker("role:read"))],
)
async def list_permissions(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """List all system permissions."""
    from app.modules.auth.repository import PermissionRepository
    repo = PermissionRepository(db)
    perms = await repo.list_all()
    return ApiResponse(
        data=[
            PermissionResponse(
                id=p.id, code=p.code, display_name=p.display_name,
                module=p.module, description=p.description,
            )
            for p in perms
        ],
        request_id=getattr(request.state, "request_id", ""),
    )


# ─── Departments ─────────────────────────────────────────────────────────────

@router.get(
    "/departments",
    response_model=ApiResponse[list[DepartmentResponse]],
    tags=["departments"],
)
async def list_departments(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all departments."""
    svc = DepartmentService(db)
    depts = await svc.list_departments()
    return ApiResponse(
        data=[
            DepartmentResponse(
                id=d.id, name=d.name, display_name=d.display_name,
                description=d.description, head_user_id=d.head_user_id,
                allowed_days=d.allowed_days, is_active=d.is_active,
                created_at=d.created_at,
            )
            for d in depts
        ],
        request_id=getattr(request.state, "request_id", ""),
    )


@router.post(
    "/departments",
    response_model=ApiResponse[DepartmentResponse],
    tags=["departments"],
    dependencies=[Depends(PermissionChecker("settings:admin"))],
    status_code=201,
)
async def create_department(
    data: DepartmentCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Create a new department."""
    svc = DepartmentService(db)
    dept = await svc.create_department(data.name, data.display_name, data.description, data.allowed_days)
    return ApiResponse(
        data=DepartmentResponse(
            id=dept.id, name=dept.name, display_name=dept.display_name,
            description=dept.description, head_user_id=dept.head_user_id,
            allowed_days=dept.allowed_days, is_active=dept.is_active,
            created_at=dept.created_at,
        ),
        message="Department created",
        request_id=getattr(request.state, "request_id", ""),
    )


@router.patch(
    "/departments/{dept_id}",
    response_model=ApiResponse[DepartmentResponse],
    tags=["departments"],
    dependencies=[Depends(PermissionChecker("settings:admin"))],
)
async def update_department(
    dept_id: str,
    data: DepartmentUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Update a department."""
    svc = DepartmentService(db)
    dept = await svc.update_department(dept_id, **data.model_dump(exclude_unset=True))
    return ApiResponse(
        data=DepartmentResponse(
            id=dept.id, name=dept.name, display_name=dept.display_name,
            description=dept.description, head_user_id=dept.head_user_id,
            allowed_days=dept.allowed_days, is_active=dept.is_active,
            created_at=dept.created_at,
        ),
        message="Department updated",
        request_id=getattr(request.state, "request_id", ""),
    )
