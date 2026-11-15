"""
Module 5: Purchase Department — Database Schema Migration
Adds necessary columns and tables for Module 5 Purchase Requirements and Status Lifecycle.
"""
import asyncio
from sqlalchemy import text
from app.core.database import engine

STATEMENTS = [
    # purchase_requirements columns
    "ALTER TABLE purchase_requirements ALTER COLUMN sales_order_id DROP NOT NULL;",
    "ALTER TABLE purchase_requirements ADD COLUMN IF NOT EXISTS is_manual BOOLEAN DEFAULT FALSE;",
    "ALTER TABLE purchase_requirements ADD COLUMN IF NOT EXISTS order_type VARCHAR(50) DEFAULT 'SHORTAGE_BASED';",
    "ALTER TABLE purchase_requirements ADD COLUMN IF NOT EXISTS pr_number VARCHAR(50);",
    "ALTER TABLE purchase_requirements ADD COLUMN IF NOT EXISTS sequence_number INTEGER DEFAULT 1;",
    "ALTER TABLE purchase_requirements ADD COLUMN IF NOT EXISTS store_check_id VARCHAR(36);",
    "ALTER TABLE purchase_requirements ADD COLUMN IF NOT EXISTS required_by_date TIMESTAMPTZ;",

    # purchase_requirement_items columns
    "ALTER TABLE purchase_requirement_items ADD COLUMN IF NOT EXISTS available_quantity FLOAT DEFAULT 0.0;",
    "ALTER TABLE purchase_requirement_items ADD COLUMN IF NOT EXISTS shortage_quantity FLOAT DEFAULT 0.0;",
    "ALTER TABLE purchase_requirement_items ADD COLUMN IF NOT EXISTS supplier_id VARCHAR(36);",
    "ALTER TABLE purchase_requirement_items ADD COLUMN IF NOT EXISTS purchase_order_id VARCHAR(36);",
    "ALTER TABLE purchase_requirement_items ADD COLUMN IF NOT EXISTS po_number VARCHAR(50);",
    "ALTER TABLE purchase_requirement_items ADD COLUMN IF NOT EXISTS po_date TIMESTAMPTZ;",
    "ALTER TABLE purchase_requirement_items ADD COLUMN IF NOT EXISTS required_by_date TIMESTAMPTZ;",
    "ALTER TABLE purchase_requirement_items ADD COLUMN IF NOT EXISTS expected_inward_date TIMESTAMPTZ;",
    "ALTER TABLE purchase_requirement_items ADD COLUMN IF NOT EXISTS actual_inward_date TIMESTAMPTZ;",
    "ALTER TABLE purchase_requirement_items ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Purchase Required';",
    "ALTER TABLE purchase_requirement_items ADD COLUMN IF NOT EXISTS rejected_quantity FLOAT DEFAULT 0.0;",
    "ALTER TABLE purchase_requirement_items ADD COLUMN IF NOT EXISTS reopened_from_item_id VARCHAR(36);",

    # purchase_orders columns
    "ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS actual_delivery_date TIMESTAMPTZ;",

    # purchase_requirement_status_histories table
    """
    CREATE TABLE IF NOT EXISTS purchase_requirement_status_histories (
        id VARCHAR(36) PRIMARY KEY,
        requirement_id VARCHAR(36) REFERENCES purchase_requirements(id) ON DELETE CASCADE,
        item_id VARCHAR(36) REFERENCES purchase_requirement_items(id) ON DELETE CASCADE,
        from_status VARCHAR(50),
        to_status VARCHAR(50) NOT NULL,
        changed_by VARCHAR(36) REFERENCES users(id),
        changed_at TIMESTAMPTZ NOT NULL,
        remarks TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ
    );
    """
]

async def migrate():
    async with engine.begin() as conn:
        print("Running Module 5 database schema migrations...")
        for stmt in STATEMENTS:
            await conn.execute(text(stmt.strip()))
        print("✔ Module 5 database schema migrated successfully!")

if __name__ == "__main__":
    asyncio.run(migrate())
