import asyncio
import asyncpg
import sqlite3
import os

PG_URL = "postgresql://postgres.jodgtzmbakaweqlxmcnt:Pramod%408225@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres"
SQLITE_PATH = "/home/pramodcarpenter/CRM/crm.db"

TABLES_TO_TRUNCATE = [
    # System logs, tokens & notifications
    "audit_logs",
    "notifications",
    "workflow_events",
    "tasks",
    "refresh_tokens",

    # Store & Material Transactions
    "store_check_items",
    "store_checks",
    "stock_ledgers",
    "material_receipts",
    "material_inward_items",
    "material_inwards",
    "material_reservations",

    # Purchase & Procurement
    "purchase_order_status_historys",
    "purchase_order_items",
    "purchase_orders",
    "supplier_quotations",
    "purchase_requirement_status_histories",
    "purchase_requirement_items",
    "purchase_requirements",
    "suppliers",

    # BOM & Design
    "bom_items",
    "bom_headers",
    "design_documents",
    "drawing_approvals",
    "drawing_revision_cycles",
    "drawing_revisions",
    "drawings",

    # Sales & Customers
    "sales_order_items",
    "sales_orders",
    "customers",

    # Materials & Locations (Operational masters)
    "materials",
    "storage_locations",
    "warehouses",
]

async def clean_supabase():
    print("--- Cleaning Supabase PostgreSQL ---")
    conn = await asyncpg.connect(PG_URL, statement_cache_size=0)
    
    # Check admin user before
    admin_before = await conn.fetch("SELECT id, email, is_superadmin, is_active FROM users")
    print("Admin user before:", [dict(u) for u in admin_before])

    # Truncate tables with CASCADE
    table_list_str = ", ".join([f'"{t}"' for t in TABLES_TO_TRUNCATE])
    query = f"TRUNCATE TABLE {table_list_str} CASCADE;"
    print("Executing TRUNCATE on Supabase...")
    await conn.execute(query)
    print("Truncate completed successfully!")

    # Verify admin user and preserved tables
    admin_after = await conn.fetch("SELECT id, email, is_superadmin, is_active FROM users")
    print("Admin user after:", [dict(u) for u in admin_after])

    # Check counts of cleared tables
    cleared_counts = {}
    for t in TABLES_TO_TRUNCATE:
        cnt = await conn.fetchval(f'SELECT count(*) FROM "{t}"')
        cleared_counts[t] = cnt

    print("Checking cleared tables counts (should all be 0):")
    non_zero = {k: v for k, v in cleared_counts.items() if v > 0}
    if non_zero:
        print("WARNING: Some tables still have rows:", non_zero)
    else:
        print("All target tables are completely clean (0 rows)!")

    # Check preserved tables counts
    preserved = ["users", "departments", "roles", "user_roles", "permissions", "role_permissions", "units", "material_categories", "production_stage_masters"]
    print("\nPreserved tables status:")
    for pt in preserved:
        cnt = await conn.fetchval(f'SELECT count(*) FROM "{pt}"')
        print(f"  - {pt}: {cnt} rows")

    await conn.close()

def clean_sqlite():
    if not os.path.exists(SQLITE_PATH):
        print(f"SQLite file {SQLITE_PATH} does not exist, skipping.")
        return

    print("\n--- Cleaning SQLite crm.db ---")
    conn = sqlite3.connect(SQLITE_PATH)
    cursor = conn.cursor()
    cursor.execute("PRAGMA foreign_keys = OFF;")

    for t in TABLES_TO_TRUNCATE:
        try:
            cursor.execute(f'DELETE FROM "{t}";')
        except sqlite3.OperationalError as e:
            # table might not exist in sqlite
            pass

    conn.commit()
    cursor.execute("PRAGMA foreign_keys = ON;")
    print("SQLite crm.db cleaned successfully!")
    conn.close()

async def main():
    await clean_supabase()
    clean_sqlite()

if __name__ == "__main__":
    asyncio.run(main())

