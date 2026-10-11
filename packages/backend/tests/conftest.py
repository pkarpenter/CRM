"""
Test Configuration & Fixtures
"""

import asyncio
from typing import AsyncGenerator
import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
import app.core.models  # Register all models
from app.core.security import create_access_token, hash_password
from app.main import app
from app.modules.auth.models import PermissionModel, Role, RolePermission, User, UserRole
from app.core.permissions import Permission

TEST_DB_URL = "sqlite+aiosqlite:///:memory:"

# Use StaticPool for SQLite in-memory to maintain same connection across operations
test_engine = create_async_engine(
    TEST_DB_URL, 
    echo=False,
    poolclass=StaticPool,
    connect_args={"check_same_thread": False}
)
test_session_factory = async_sessionmaker(test_engine, expire_on_commit=False, class_=AsyncSession)


@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture(scope="function")
async def db_session() -> AsyncGenerator[AsyncSession, None]:
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with test_session_factory() as session:
        # Seed permissions
        for p in Permission:
            pm = PermissionModel(
                id=p.value,
                code=p.value,
                display_name=p.value,
                module=p.value.split(":")[0],
            )
            session.add(pm)

        # Seed superadmin role
        admin_role = Role(
            id="role-superadmin",
            name="super_admin",
            display_name="Super Admin",
            is_system=True,
        )
        session.add(admin_role)
        await session.flush()

        for p in Permission:
            rp = RolePermission(
                id=f"rp-{p.value}",
                role_id=admin_role.id,
                permission_id=p.value,
            )
            session.add(rp)

        # Seed superadmin user
        admin_user = User(
            id="user-superadmin-id",
            email="admin@crm.internal",
            password_hash=hash_password("Admin@123456"),
            first_name="Super",
            last_name="Admin",
            is_active=True,
            is_superadmin=True,
        )
        session.add(admin_user)
        await session.flush()

        ur = UserRole(
            id="ur-admin",
            user_id=admin_user.id,
            role_id=admin_role.id,
        )
        session.add(ur)
        await session.commit()

        yield session

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture(scope="function")
async def client(db_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    async def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    token = create_access_token({"sub": "user-superadmin-id", "email": "admin@crm.internal"})
    headers = {"Authorization": f"Bearer {token}"}

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test", headers=headers) as ac:
        yield ac

    app.dependency_overrides.clear()
