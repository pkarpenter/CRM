import asyncio
import asyncpg
import json
import os
from datetime import datetime, date
from decimal import Decimal
import uuid

DB_URL = "postgresql://postgres.jodgtzmbakaweqlxmcnt:Pramod%408225@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres"
OUTPUT_MD = "/home/pramodcarpenter/CRM/CRM_DATABASE_EXPORT.md"

TABLE_CATEGORIES = {
    "Sales & Customers": [
        "customers",
        "sales_orders",
        "sales_order_items",
    ],
    "Design & Engineering": [
        "drawings",
        "drawing_revisions",
        "drawing_revision_cycles",
        "drawing_approvals",
        "design_documents",
    ],
    "Bill of Materials (BOM)": [
        "bom_headers",
        "bom_items",
    ],
    "Procurement & Purchase": [
        "suppliers",
        "purchase_requirements",
        "purchase_requirement_items",
        "purchase_requirement_status_histories",
        "supplier_quotations",
        "purchase_orders",
        "purchase_order_items",
        "purchase_order_status_historys",
    ],
    "Inventory & Warehouse": [
        "material_categories",
        "units",
        "materials",
        "warehouses",
        "storage_locations",
        "stock_ledgers",
        "store_checks",
        "store_check_items",
        "material_reservations",
        "material_inwards",
        "material_inward_items",
        "material_receipts",
    ],
    "Production": [
        "production_stage_masters",
    ],
    "User Management & Access Control": [
        "users",
        "departments",
        "roles",
        "user_roles",
        "permissions",
        "role_permissions",
        "refresh_tokens",
    ],
    "Tasks, Workflow & System Logs": [
        "tasks",
        "workflow_events",
        "notifications",
        "audit_logs",
    ],
}

def clean_val(col_name, val):
    if val is None:
        return "-"
    if "password" in col_name.lower() or "hashed_password" in col_name.lower():
        return "`[PROTECTED_HASH]`"
    if isinstance(val, (datetime, date)):
        return val.strftime("%Y-%m-%d %H:%M") if isinstance(val, datetime) else str(val)
    if isinstance(val, Decimal):
        return f"{float(val):g}"
    if isinstance(val, uuid.UUID):
        return str(val)
    if isinstance(val, (dict, list)):
        txt = json.dumps(val, ensure_ascii=False)
        if len(txt) > 80:
            return f"`{txt[:77]}...`"
        return f"`{txt}`"
    txt = str(val).replace("\n", " ").replace("|", "\\|")
    if len(txt) > 100:
        return txt[:97] + "..."
    return txt

async def main():
    print("Connecting to Supabase PostgreSQL...")
    conn = await asyncpg.connect(DB_URL, statement_cache_size=0)
    
    # Get all tables in public schema
    all_tables_records = await conn.fetch("""
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema='public'
        ORDER BY table_name
    """)
    all_table_names = [r["table_name"] for r in all_tables_records]
    
    table_counts = {}
    for tname in all_table_names:
        cnt = await conn.fetchval(f'SELECT count(*) FROM "{tname}"')
        table_counts[tname] = cnt

    md_lines = []
    generated_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    md_lines.append("# CRM Database Complete Data Export")
    md_lines.append(f"> **Database**: Supabase PostgreSQL (Cloud Database: `aws-0-ap-southeast-1.pooler.supabase.com`)  ")
    md_lines.append(f"> **Export Date & Time**: {generated_at}  ")
    md_lines.append(f"> **Total Tables in DB**: {len(all_table_names)}  ")
    md_lines.append(f"> **Tables with Data**: {sum(1 for cnt in table_counts.values() if cnt > 0)}  ")
    md_lines.append(f"> **Empty Tables**: {sum(1 for cnt in table_counts.values() if cnt == 0)}  ")
    md_lines.append("\n---\n")

    # Table of Contents & Inventory Summary
    md_lines.append("## 📊 Database Summary & Table Counts\n")
    md_lines.append("| Module / Category | Table Name | Total Records | Status |")
    md_lines.append("| :--- | :--- | :---: | :--- |")

    categorized_tables = set()
    for category, tables in TABLE_CATEGORIES.items():
        for tname in tables:
            categorized_tables.add(tname)
            cnt = table_counts.get(tname, 0)
            status = "✅ Has Data" if cnt > 0 else "⚪ Empty (0)"
            md_lines.append(f"| {category} | [`{tname}`](#{tname.replace('_', '-')}) | {cnt} | {status} |")
    
    # Any table not in categories
    uncategorized = [t for t in all_table_names if t not in categorized_tables]
    for tname in uncategorized:
        cnt = table_counts.get(tname, 0)
        status = "✅ Has Data" if cnt > 0 else "⚪ Empty (0)"
        md_lines.append(f"| Other / Miscellaneous | [`{tname}`](#{tname.replace('_', '-')}) | {cnt} | {status} |")

    md_lines.append("\n---\n")

    # Now Module by Module Data
    for category, tables in TABLE_CATEGORIES.items():
        md_lines.append(f"## 📁 Module: {category}\n")
        for tname in tables:
            cnt = table_counts.get(tname, 0)
            md_lines.append(f"### <a id=\"{tname.replace('_', '-')}\"></a>Table: `{tname}` ({cnt} records)\n")
            
            if cnt == 0:
                md_lines.append("_Is table me abhi koi data nahi hai (0 records)._\n")
                continue

            # Fetch columns and data
            rows = await conn.fetch(f'SELECT * FROM "{tname}"')
            if not rows:
                md_lines.append("_Koi data nahi mila._\n")
                continue

            columns = list(rows[0].keys())

            # If it's role_permissions and 261 rows, let's also provide a nice summary or compact representation
            if tname == "role_permissions" and len(rows) > 100:
                md_lines.append(f"> **Note**: Is table me total **{len(rows)}** role-permission mappings hain. Neeche tabular format me poora data diya gaya hai.\n")

            # Create Markdown Table
            headers = [f"**{col}**" for col in columns]
            md_lines.append("| " + " | ".join(headers) + " |")
            md_lines.append("| " + " | ".join([":---" for _ in columns]) + " |")

            for r in rows:
                row_vals = [clean_val(col, r[col]) for col in columns]
                md_lines.append("| " + " | ".join(row_vals) + " |")
            
            md_lines.append("\n")

    # Also handle uncategorized tables if any have data
    uncat_with_data = [t for t in uncategorized if table_counts.get(t, 0) > 0]
    if uncat_with_data:
        md_lines.append("## 📁 Other Tables with Data\n")
        for tname in uncat_with_data:
            cnt = table_counts[tname]
            md_lines.append(f"### <a id=\"{tname.replace('_', '-')}\"></a>Table: `{tname}` ({cnt} records)\n")
            rows = await conn.fetch(f'SELECT * FROM "{tname}"')
            if rows:
                columns = list(rows[0].keys())
                headers = [f"**{col}**" for col in columns]
                md_lines.append("| " + " | ".join(headers) + " |")
                md_lines.append("| " + " | ".join([":---" for _ in columns]) + " |")
                for r in rows:
                    row_vals = [clean_val(col, r[col]) for col in columns]
                    md_lines.append("| " + " | ".join(row_vals) + " |")
                md_lines.append("\n")

    # Empty tables summary
    empty_tables = [t for t in all_table_names if table_counts.get(t, 0) == 0]
    md_lines.append("## ⚪ Tables with 0 Records (Schema Only)\n")
    md_lines.append("Ye tables database schema me registered hain lekin filhal inme koi record inserted nahi hai:\n")
    for et in empty_tables:
        md_lines.append(f"- `{et}`")
    md_lines.append("\n")

    content = "\n".join(md_lines)
    with open(OUTPUT_MD, "w", encoding="utf-8") as f:
        f.write(content)

    print(f"Successfully generated {OUTPUT_MD} with {len(content)} characters!")
    await conn.close()

if __name__ == "__main__":
    asyncio.run(main())

