"""
Regression test: cached auth user must survive per-request session lifecycle.

Production `get_db` opens AND closes a fresh session per request. Session
close rolls back the still-open transaction, which expires every ORM object
bound to that session. The in-memory user cache must therefore hold a
detached, fully-loaded snapshot — never a session-bound instance — otherwise
every cache hit crashes with:

    DetachedInstanceError: Instance <User ...> is not bound to a Session
    (random 500s on approvals and other repeated calls)
"""

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

import conftest
from app.core.database import get_db
from app.core.security import create_access_token
from app.main import app
from app.modules.auth.dependencies import _USER_CACHE


@pytest_asyncio.fixture(scope="function")
async def per_request_client(db_session):
    """Client that opens/closes a fresh DB session per request (production behavior)."""

    async def override_get_db():
        async with conftest.test_session_factory() as session:
            try:
                yield session
            except Exception:
                await session.rollback()
                raise
            finally:
                await session.close()

    app.dependency_overrides[get_db] = override_get_db
    token = create_access_token({"sub": "user-superadmin-id", "email": "admin@crm.internal"})
    transport = ASGITransport(app=app)
    async with AsyncClient(
        transport=transport,
        base_url="http://test",
        headers={"Authorization": f"Bearer {token}"},
    ) as ac:
        yield ac
    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_repeated_authed_requests_with_fresh_sessions(per_request_client: AsyncClient):
    _USER_CACHE.clear()
    try:
        first = await per_request_client.get("/api/v1/auth/me")
        assert first.status_code == 200

        # Second + third requests are served from the user cache while their
        # sessions open/close around them — must still be 200, not 500.
        second = await per_request_client.get("/api/v1/auth/me")
        assert second.status_code == 200
        assert second.json()["data"]["id"] == first.json()["data"]["id"]
        assert second.json()["data"]["email"] == "admin@crm.internal"

        third = await per_request_client.get("/api/v1/auth/me")
        assert third.status_code == 200
    finally:
        _USER_CACHE.clear()


@pytest.mark.asyncio
async def test_cache_survives_failed_request_rollback(per_request_client: AsyncClient):
    """The session that POPULATES the cache belongs to the cache-filling
    request itself. If that request fails after auth, get_db rolls its session
    back, expiring every object bound to it — including the just-cached user.
    The cache must hold a detached snapshot immune to this, otherwise all
    later cache hits 500 with DetachedInstanceError (the random-approval-500s
    production bug: one failed approval poisoned auth for 60s)."""
    _USER_CACHE.clear()
    try:
        # Cold cache + failing request: populates then poisons the cache.
        failed = await per_request_client.post(
            "/api/v1/design/revisions/does-not-exist/approval",
            json={"action": "APPROVED", "comments": "boom"},
        )
        assert failed.status_code == 404

        # Cache hit after the poisoning rollback must still work.
        again = await per_request_client.get("/api/v1/auth/me")
        assert again.status_code == 200
        assert again.json()["data"]["email"] == "admin@crm.internal"
    finally:
        _USER_CACHE.clear()
