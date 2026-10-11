"""
Add Module 3 columns and tables to Supabase PostgreSQL database if missing (individual statements).
"""
import asyncio
from sqlalchemy import text
from app.core.database import engine

STATEMENTS = [
    "ALTER TABLE bom_headers ADD COLUMN IF NOT EXISTS drawing_id VARCHAR(36);",
    "ALTER TABLE bom_headers ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;",
    "ALTER TABLE bom_headers ADD COLUMN IF NOT EXISTS completed_by VARCHAR(36);",
    "ALTER TABLE bom_headers ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;",
    "ALTER TABLE bom_headers ADD COLUMN IF NOT EXISTS approved_by VARCHAR(36);",
    "ALTER TABLE bom_items ADD COLUMN IF NOT EXISTS part_number VARCHAR(100);",
    "ALTER TABLE bom_items ADD COLUMN IF NOT EXISTS component_description VARCHAR(500);",
    """
    CREATE TABLE IF NOT EXISTS drawing_revision_cycles (
        id VARCHAR(36) PRIMARY KEY,
        drawing_id VARCHAR(36) REFERENCES drawings(id) ON DELETE CASCADE,
        revision_number VARCHAR(50) NOT NULL,
        cycle_number INTEGER NOT NULL DEFAULT 1,
        start_time TIMESTAMPTZ NOT NULL,
        review_time TIMESTAMPTZ NOT NULL,
        duration_hours FLOAT NOT NULL DEFAULT 0.0,
        action VARCHAR(50) NOT NULL,
        comments TEXT,
        reviewer_id VARCHAR(36) REFERENCES users(id),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ,
        is_deleted BOOLEAN DEFAULT FALSE,
        deleted_at TIMESTAMPTZ,
        deleted_by VARCHAR(36),
        created_by VARCHAR(36),
        updated_by VARCHAR(36)
    );
    """
]

async def migrate():
    async with engine.begin() as conn:
        print("Running database column migrations one-by-one...")
        for stmt in STATEMENTS:
            await conn.execute(text(stmt.strip()))
        print("✔ Database schema migrated successfully!")

if __name__ == "__main__":
    asyncio.run(migrate())
