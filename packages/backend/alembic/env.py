import asyncio
from logging.config import fileConfig

from alembic import context
from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import async_engine_from_config

from app.core.config import get_settings
from app.core.database import Base

# Import all models so that Base.metadata has all table definitions
from app.modules.attachments.models import Attachment
from app.modules.audit_logs.models import AuditLog
from app.modules.auth.models import Department, PermissionModel, RefreshToken, Role, RolePermission, User, UserRole
from app.modules.bom.models import BOMHeader, BOMItem
from app.modules.customers.models import Customer
from app.modules.design.models import DesignTask, Drawing, DrawingApproval, DrawingRevision
from app.modules.dispatch.models import Dispatch, DispatchDocument
from app.modules.inventory.models import MaterialIssue, MaterialReceipt, MaterialReservation, StockLedger
from app.modules.masters.models import (
    Material,
    MaterialCategory,
    ProductionStageMaster,
    StorageLocation,
    Supplier,
    Unit,
    Warehouse,
)
from app.modules.notifications.models import Notification, NotificationPreference, NotificationTemplate
from app.modules.production.models import (
    ProductionJob,
    ProductionOutput,
    ProductionPlan,
    ProductionStage,
    ProductionStageLog,
)
from app.modules.purchase.models import (
    PurchaseOrder,
    PurchaseOrderItem,
    PurchaseOrderStatusHistory,
    PurchaseRequirement,
    PurchaseRequirementItem,
    SupplierQuotation,
)
from app.modules.sales_orders.models import SalesOrder, SalesOrderItem
from app.modules.tasks.models import Hold, Task
from app.workflow.events import WorkflowEvent

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

settings = get_settings()
# Escape % for alembic config parser interpolation
db_url = settings.DATABASE_URL.replace("%", "%%")
config.set_main_option("sqlalchemy.url", db_url)

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode."""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection: Connection) -> None:
    context.configure(connection=connection, target_metadata=target_metadata)
    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    """In this scenario we need to create an Engine and associate a connection with the context."""
    connectable = async_engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)

    await connectable.dispose()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode."""
    asyncio.run(run_async_migrations())


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
