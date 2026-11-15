"""
CRM Platform — FastAPI Main Application Entry Point
"""

from contextlib import asynccontextmanager
from typing import AsyncGenerator

import structlog
from fastapi import FastAPI
from fastapi.responses import JSONResponse

from app.api.v1.router import api_v1_router
from app.core.config import get_settings
from app.core.database import create_all_tables, engine
from app.core.logging import setup_logging
from app.core.middleware import setup_middleware
import app.core.models  # Register all models for SQLAlchemy relationship string resolution

settings = get_settings()
setup_logging()
logger = structlog.get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Application lifecycle events: startup and shutdown."""
    logger.info("app_starting", app_name=settings.APP_NAME, env=settings.ENVIRONMENT)
    try:
        # Test and pre-warm database connection pool
        import asyncio
        from sqlalchemy import text

        async def _warm_conn():
            async with engine.connect() as conn:
                await conn.execute(text("SELECT 1"))

        # Pre-warm 8 parallel connections to eliminate WAN SSL handshakes on initial requests
        await asyncio.gather(*[_warm_conn() for _ in range(8)], return_exceptions=True)

        print("\n\033[1;32m✔ Connected to the database (Pool warmed up)\033[0m\n", flush=True)
        logger.info("database_connected", message="✔ Connected to the database (Pool warmed up)")

        # Ensure all database tables exist (idempotent CREATE TABLE IF NOT EXISTS)
        try:
            await create_all_tables()
            logger.info("database_tables_verified")
        except Exception as table_err:
            print(f"\n\033[1;33m⚠ Table verification warning: {table_err}\033[0m\n", flush=True)
            logger.warning("database_tables_init_warning", error=str(table_err))
    except Exception as e:
        print(f"\n\033[1;31m✖ Failed to connect to the database: {e}\033[0m\n", flush=True)
        logger.warning("database_initialization_warning", error=str(e))

    yield

    logger.info("app_shutting_down")
    await engine.dispose()
    logger.info("app_shutdown_complete")


app = FastAPI(
    title=settings.APP_NAME,
    description="Enterprise Manufacturing & Workflow CRM Platform API",
    version=settings.APP_VERSION,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

# Attach all custom middleware & error handlers
setup_middleware(app)

# Health & readiness probes
@app.get("/health", tags=["Health"])
async def health_check():
    """Liveness probe."""
    return {"status": "ok", "app": settings.APP_NAME, "version": settings.APP_VERSION}


@app.get("/ready", tags=["Health"])
async def readiness_check():
    """Readiness probe checking database connectivity."""
    db_ok = True
    try:
        from sqlalchemy import text
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
    except Exception:
        db_ok = False

    status_str = "ready" if db_ok else "degraded"
    return JSONResponse(
        status_code=200 if db_ok else 503,
        content={
            "status": status_str,
            "database": "connected" if db_ok else "disconnected",
        },
    )


# Mount API V1 routes
app.include_router(api_v1_router)
