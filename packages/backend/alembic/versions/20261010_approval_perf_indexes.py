"""Approval perf indexes: speed up drawing approval from ~15s to ms

Revision ID: 20261010_approval_perf
Revises: 462854eb4713
Create Date: 2026-10-10
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '20261010_approval_perf'
down_revision: Union[str, None] = '462854eb4713'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()
    existing = set()
    try:
        existing = {r[0] for r in conn.exec_driver_sql(
            "SELECT indexname FROM pg_indexes WHERE schemaname = 'public'"
        ).fetchall()}
    except Exception:
        pass

    def _create(name, table, cols):
        if name in existing:
            return
        try:
            op.create_index(name, table, cols, unique=False)
        except Exception:
            pass  # index may already exist (e.g. auto-created via create_all)

    _create('ix_drawing_revisions_drawing_id', 'drawing_revisions', ['drawing_id'])
    _create('ix_drawing_revisions_drawing_rev', 'drawing_revisions', ['drawing_id', 'revision_number'])
    _create('ix_tasks_so_type_status', 'tasks', ['sales_order_id', 'task_type', 'status'])


def downgrade() -> None:
    for name, table in [
        ('ix_tasks_so_type_status', 'tasks'),
        ('ix_drawing_revisions_drawing_rev', 'drawing_revisions'),
        ('ix_drawing_revisions_drawing_id', 'drawing_revisions'),
    ]:
        try:
            op.drop_index(name, table_name=table)
        except Exception:
            pass
