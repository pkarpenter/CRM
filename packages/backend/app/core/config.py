"""
CRM Platform — Application Configuration

Centralized settings loaded from environment variables via pydantic-settings.
All configuration is validated at startup. Missing required values will
prevent the application from starting.
"""

from functools import lru_cache
from pathlib import Path
from typing import Optional

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Safely resolve root directory to avoid IndexError in containerized environments (e.g. Render / Docker)
def _get_root_dir() -> Path:
    _resolved = Path(__file__).resolve()
    for parent in _resolved.parents:
        if (parent / ".git").exists() or (parent / "packages").exists() or (parent / ".env").exists():
            return parent
    if len(_resolved.parents) > 4:
        return _resolved.parents[4]
    return _resolved.parents[-1] if _resolved.parents else _resolved.parent


_ROOT_DIR = _get_root_dir()


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=(_ROOT_DIR / ".env", ".env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ─── Application ──────────────────────────────────────────────────────────
    APP_ENV: str = "development"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False
    APP_NAME: str = "CRM Platform"
    APP_VERSION: str = "1.0.0"

    # ─── Server ───────────────────────────────────────────────────────────────
    BACKEND_HOST: str = "0.0.0.0"
    BACKEND_PORT: int = 8000
    BACKEND_URL: str = "http://localhost:8000"
    BACKEND_WORKERS: int = 4

    # ─── Frontend ─────────────────────────────────────────────────────────────
    FRONTEND_URL: str = "http://localhost:3000"

    # ─── Database ─────────────────────────────────────────────────────────────
    DATABASE_URL: str = "postgresql+asyncpg://crm_user:crm_password@localhost:5432/crm_db"
    DATABASE_POOL_SIZE: int = 20
    DATABASE_MAX_OVERFLOW: int = 10
    DATABASE_ECHO: bool = False

    # ─── Redis ────────────────────────────────────────────────────────────────
    REDIS_URL: str = "redis://localhost:6379/0"
    REDIS_CACHE_DB: int = 1

    # ─── JWT ──────────────────────────────────────────────────────────────────
    JWT_SECRET_KEY: str = "change-this-in-production-min-32-characters-long"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # ─── CORS ─────────────────────────────────────────────────────────────────
    CORS_ORIGINS: str = "http://localhost:3000"

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]

    # ─── Storage ──────────────────────────────────────────────────────────────
    STORAGE_PROVIDER: str = "minio"  # minio | s3 | r2 | supabase
    STORAGE_BUCKET: str = "crm-uploads"
    STORAGE_ACCESS_KEY: str = "minioadmin"
    STORAGE_SECRET_KEY: str = "minioadmin"
    STORAGE_ENDPOINT: Optional[str] = "http://localhost:9000"
    STORAGE_REGION: str = "us-east-1"
    STORAGE_USE_SSL: bool = False
    MAX_UPLOAD_SIZE_MB: int = 50

    @property
    def max_upload_size_bytes(self) -> int:
        return self.MAX_UPLOAD_SIZE_MB * 1024 * 1024

    # ─── Email ────────────────────────────────────────────────────────────────
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = "noreply@crm-platform.com"
    SMTP_FROM_NAME: str = "CRM Platform"
    SMTP_USE_TLS: bool = True

    # ─── WhatsApp ─────────────────────────────────────────────────────────────
    WHATSAPP_PROVIDER: str = "mock"
    WHATSAPP_API_KEY: str = ""
    WHATSAPP_API_URL: str = ""

    # ─── Initial Admin ────────────────────────────────────────────────────────
    ADMIN_EMAIL: str = "admin@crm-platform.com"
    ADMIN_PASSWORD: str = "admin123456"
    ADMIN_FIRST_NAME: str = "System"
    ADMIN_LAST_NAME: str = "Admin"

    # ─── Timezone ─────────────────────────────────────────────────────────────
    DEFAULT_TIMEZONE: str = "Asia/Kolkata"

    # ─── Logging ──────────────────────────────────────────────────────────────
    LOG_LEVEL: str = "INFO"
    LOG_FORMAT: str = "json"

    # ─── Rate Limiting ────────────────────────────────────────────────────────
    RATE_LIMIT_PER_MINUTE: int = 60

    # ─── Security ─────────────────────────────────────────────────────────────
    BCRYPT_ROUNDS: int = 12
    REQUEST_ID_HEADER: str = "X-Request-ID"

    # ─── Celery ───────────────────────────────────────────────────────────────
    CELERY_BROKER_URL: str = "redis://localhost:6379/2"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/2"
    CELERY_TIMEZONE: str = "Asia/Kolkata"

    @property
    def is_production(self) -> bool:
        return self.APP_ENV == "production"

    @property
    def is_development(self) -> bool:
        return self.APP_ENV == "development"

    @property
    def sync_database_url(self) -> str:
        """Return synchronous database URL for Alembic."""
        return self.DATABASE_URL.replace("postgresql+asyncpg", "postgresql+psycopg2")


@lru_cache()
def get_settings() -> Settings:
    """Cached settings instance — loaded once at startup."""
    return Settings()
