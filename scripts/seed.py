"""
Database Seed Script

Seeds:
- System permissions & default roles (with full permission mappings)
- Departments with allowed_days SLAs
- Initial superadmin user (admin@crm.internal / Admin@123456)
- Units of measurement
- Material categories
- Materials
- Warehouses and storage locations
- Production stages
- Sample customer and sample orders for immediate usability
"""

import asyncio
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from uuid import uuid4

# Ensure packages/backend is in sys.path
backend_dir = Path(__file__).resolve().parent.parent / "packages" / "backend"
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

import structlog
from sqlalchemy import select

from app.core.constants import DEFAULT_DEPARTMENT_ALLOWED_DAYS
from app.core.database import async_session_factory, create_all_tables
from app.core.permissions import ROLE_PERMISSIONS, Permission
from app.core.security import hash_password
from app.modules.auth.models import (
    Department,
    PermissionModel,
    Role,
    RolePermission,
    User,
    UserRole,
)
from app.modules.customers.models import Customer
from app.modules.masters.models import (
    Material,
    MaterialCategory,
    ProductionStageMaster,
    StorageLocation,
    Supplier,
    Unit,
    Warehouse,
)

logger = structlog.get_logger(__name__)


async def seed_database() -> None:
    logger.info("seed_starting")
    await create_all_tables()

    async with async_session_factory() as db:
        # 1. Permissions
        existing_perms = set((await db.execute(select(PermissionModel.code))).scalars().all())
        for perm in Permission:
            if perm.value not in existing_perms:
                parts = perm.value.split(":")
                module = parts[0] if len(parts) > 1 else "general"
                display_name = perm.value.replace(":", " ").title()
                db.add(
                    PermissionModel(
                        id=str(uuid4()),
                        code=perm.value,
                        display_name=display_name,
                        module=module,
                        description=f"Permission for {perm.value}",
                    )
                )
        await db.commit()

        # Reload permissions dict: code -> id
        all_perms_map = {
            p.code: p.id for p in (await db.execute(select(PermissionModel))).scalars().all()
        }

        # 2. Roles
        existing_roles = {r.name: r for r in (await db.execute(select(Role))).scalars().all()}
        roles_to_seed = [
            ("super_admin", "Super Administrator", "Full system access"),
            ("admin", "Administrator", "System administration and settings"),
            ("management", "Management / Executive", "Control tower, KPI views, approvals"),
            ("manager", "Operations Manager", "Daily operations oversight"),
            ("sales", "Sales Executive", "Customer and sales order management"),
            ("design", "Design Engineer", "Drawings and revision management"),
            ("store", "Store Keeper", "Inventory ledger and material inward/outward"),
            ("purchase", "Purchase Officer", "PO and supplier management"),
            ("planning", "Production Planner", "Production plans and scheduling"),
            ("production", "Shop Floor Supervisor", "Production jobs and stage completion"),
            ("qc", "QC Inspector", "Quality inspections and defect reports"),
            ("dispatch", "Dispatch Coordinator", "Packing and shipping logistics"),
        ]

        for role_name, display_name, desc in roles_to_seed:
            if role_name not in existing_roles:
                role = Role(
                    id=str(uuid4()),
                    name=role_name,
                    display_name=display_name,
                    description=desc,
                    is_system=True,
                )
                db.add(role)
                await db.flush()
                existing_roles[role_name] = role

                # Attach default permissions
                perm_enums = ROLE_PERMISSIONS.get(role_name, [])
                for pe in perm_enums:
                    perm_id = all_perms_map.get(pe.value)
                    if perm_id:
                        db.add(
                            RolePermission(
                                id=str(uuid4()),
                                role_id=role.id,
                                permission_id=perm_id,
                            )
                        )
        await db.commit()

        # 3. Departments
        existing_depts = {d.name: d for d in (await db.execute(select(Department))).scalars().all()}
        depts_to_seed = [
            ("Sales", "Sales & Marketing", 2),
            ("Design", "Design & CAD Engineering", 3),
            ("BOM", "BOM & Material Estimation", 1),
            ("Store", "Raw Material Stores", 1),
            ("Purchase", "Procurement & Purchase", 5),
            ("Planning", "Production Planning & Scheduling", 1),
            ("Production", "Manufacturing & Assembly", 7),
            ("QC", "Quality Control & Assurance", 1),
            ("Dispatch", "Packaging & Dispatch", 2),
        ]

        for d_name, d_disp, default_days in depts_to_seed:
            if d_name not in existing_depts:
                dept = Department(
                    id=str(uuid4()),
                    name=d_name,
                    display_name=d_disp,
                    allowed_days=default_days,
                )
                db.add(dept)
                await db.flush()
                existing_depts[d_name] = dept
        await db.commit()

        # 4. Superadmin User
        from app.core.config import get_settings
        settings = get_settings()
        admin_email = settings.ADMIN_EMAIL
        admin_pass = settings.ADMIN_PASSWORD

        superadmin = (
            await db.execute(select(User).where(User.email == admin_email))
        ).scalar_one_or_none()

        if not superadmin:
            superadmin = User(
                id=str(uuid4()),
                email=admin_email,
                password_hash=hash_password(admin_pass),
                first_name=settings.ADMIN_FIRST_NAME,
                last_name=settings.ADMIN_LAST_NAME,
                is_active=True,
                is_superadmin=True,
                department_id=existing_depts.get("Sales").id if "Sales" in existing_depts else None,
            )
            db.add(superadmin)
            await db.flush()

            # Attach super_admin role
            sa_role = existing_roles.get("super_admin")
            if sa_role:
                db.add(
                    UserRole(
                        id=str(uuid4()),
                        user_id=superadmin.id,
                        role_id=sa_role.id,
                    )
                )
            await db.commit()
            logger.info("created_superadmin_user", email=admin_email)
        else:
            # Sync password with .env if updated
            superadmin.password_hash = hash_password(admin_pass)
            await db.commit()
            logger.info("updated_superadmin_password_from_env", email=admin_email)

        # 5. Units
        existing_units = {u.name: u for u in (await db.execute(select(Unit))).scalars().all()}
        units_to_seed = [
            ("Number", "NOS", "Quantity in pieces/numbers"),
            ("Kilogram", "KG", "Weight in kilograms"),
            ("Meter", "MTR", "Length in meters"),
            ("Set", "SET", "Assembled set"),
            ("Liter", "LTR", "Liquid volume"),
        ]
        for u_name, u_sym, u_desc in units_to_seed:
            if u_name not in existing_units:
                unit = Unit(id=str(uuid4()), name=u_name, symbol=u_sym, description=u_desc)
                db.add(unit)
                await db.flush()
                existing_units[u_name] = unit
        await db.commit()

        # 6. Material Categories
        existing_cats = {c.name: c for c in (await db.execute(select(MaterialCategory))).scalars().all()}
        cats_to_seed = [
            ("Raw Materials", "Raw Materials", "Sheet metals, rods, and structural steel"),
            ("Fasteners", "Hardware & Fasteners", "Bolts, nuts, washers, screws"),
            ("Electrical", "Electrical & Automation", "Motors, drives, cables, sensors"),
            ("Consumables", "Shop Consumables", "Welding wire, grinding wheels, lubricants"),
        ]
        for c_name, c_disp, c_desc in cats_to_seed:
            if c_name not in existing_cats:
                cat = MaterialCategory(id=str(uuid4()), name=c_name, display_name=c_disp, description=c_desc)
                db.add(cat)
                await db.flush()
                existing_cats[c_name] = cat
        await db.commit()

        # 7. Warehouses & Locations
        existing_whs = {w.code: w for w in (await db.execute(select(Warehouse))).scalars().all()}
        if "WH-01" not in existing_whs:
            wh = Warehouse(id=str(uuid4()), code="WH-01", name="Main Plant Warehouse", address="Shop Floor Area 1")
            db.add(wh)
            await db.flush()
            existing_whs["WH-01"] = wh

            loc1 = StorageLocation(id=str(uuid4()), warehouse_id=wh.id, code="LOC-A1", name="Raw Material Rack A1")
            loc2 = StorageLocation(id=str(uuid4()), warehouse_id=wh.id, code="LOC-B1", name="Fastener Bin B1")
            db.add(loc1)
            db.add(loc2)
            await db.commit()

        # 8. Production Stage Masters
        existing_stages = {s.name: s for s in (await db.execute(select(ProductionStageMaster))).scalars().all()}
        stages_to_seed = [
            ("CUTTING", "Laser / Plasma Cutting", 1, 4.0),
            ("FABRICATION", "Fitting & Bending", 2, 8.0),
            ("WELDING", "MIG / TIG Welding", 3, 12.0),
            ("GRINDING", "Surface Finishing & Grinding", 4, 4.0),
            ("PAINTING", "Powder Coating / Painting", 5, 6.0),
            ("ASSEMBLY", "Final Mechanical Assembly", 6, 8.0),
        ]
        for st_name, st_disp, st_seq, st_hrs in stages_to_seed:
            if st_name not in existing_stages:
                stage = ProductionStageMaster(
                    id=str(uuid4()),
                    name=st_name,
                    display_name=st_disp,
                    sequence=st_seq,
                    estimated_hours=st_hrs,
                )
                db.add(stage)
        await db.commit()

        # 9. Sample Supplier
        existing_sups = {s.name: s for s in (await db.execute(select(Supplier))).scalars().all()}
        if "Apex Steel & Alloys" not in existing_sups:
            sup = Supplier(
                id=str(uuid4()),
                name="Apex Steel & Alloys",
                contact_person="Rajesh Sharma",
                email="sales@apexsteel.in",
                phone="+91 98765 43210",
                gst_number="27AABCA1234F1Z5",
                city="Pune",
                state="Maharashtra",
                rating=5,
            )
            db.add(sup)
            await db.commit()

        # 10. Sample Materials
        existing_mats = {m.code: m for m in (await db.execute(select(Material))).scalars().all()}
        mats_to_seed = [
            ("MAT-MS-001", "MS Sheet 2.5mm HR", "Raw Materials", "Kilogram", "IS 2062", 100.0, 50.0),
            ("MAT-FAS-002", "Hex Bolt M12x50 Grade 8.8", "Fasteners", "Number", "Grade 8.8", 500.0, 200.0),
            ("MAT-CON-003", "Welding Wire ER70S-6 1.2mm", "Consumables", "Kilogram", "AWS A5.18", 50.0, 20.0),
        ]
        for m_code, m_name, c_name, u_name, grade, min_st, reorder in mats_to_seed:
            if m_code not in existing_mats:
                cat_id = existing_cats[c_name].id if c_name in existing_cats else None
                unit_id = existing_units[u_name].id if u_name in existing_units else None
                mat = Material(
                    id=str(uuid4()),
                    code=m_code,
                    name=m_name,
                    category_id=cat_id,
                    unit_id=unit_id,
                    grade=grade,
                    minimum_stock=min_st,
                    reorder_level=reorder,
                )
                db.add(mat)
        await db.commit()

        # 11. Sample Customer
        existing_custs = {c.company_name: c for c in (await db.execute(select(Customer))).scalars().all()}
        if "Precision Engineering Works Ltd" not in existing_custs:
            cust = Customer(
                id=str(uuid4()),
                company_name="Precision Engineering Works Ltd",
                contact_person="Vikram Malhotra",
                email="v.malhotra@precisioneng.com",
                phone="+91 20 2712 3456",
                mobile="+91 98220 12345",
                gst_number="27AABCU9876E1Z2",
                pan_number="AABCU9876E",
                city="Pune",
                state="Maharashtra",
                address_line_1="Plot 45, MIDC Bhosari",
                pincode="411026",
            )
            db.add(cust)
            await db.commit()

    logger.info("seed_completed_successfully")


if __name__ == "__main__":
    asyncio.run(seed_database())
