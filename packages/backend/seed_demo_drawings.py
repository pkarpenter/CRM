"""
Seed Script: Populate demo Sales Orders, Approved Drawings, Revisions, and BOMs in PostgreSQL database.
"""

import asyncio
from datetime import datetime, timedelta, timezone
from uuid import uuid4
from sqlalchemy import select

import app.core.models  # Register all models
from app.core.database import async_session_factory
from app.modules.customers.models import Customer
from app.modules.sales_orders.models import SalesOrder, SalesOrderItem
from app.modules.design.models import Drawing, DrawingRevision, DesignDocument
from app.modules.bom.models import BOMHeader, BOMItem
from app.modules.masters.models import Material
from app.modules.tasks.models import Task


async def seed():
    async with async_session_factory() as db:
        now = datetime.now(timezone.utc)
        delivery_date = now + timedelta(days=20)

        # 1. Customers
        customers_data = [
            ("Apex Engineering & Heavy Machinery Ltd", "Rohan Gupta", "rohan@apex.com", "+91 98200 11223", "Bengaluru"),
            ("Bharat PetroChem Systems", "Er. Amit Chawla", "amit@bharatpetro.com", "+91 98400 33445", "Mumbai"),
            ("Quantum Dynamics Defense Solutions", "Dave Clark", "dave@quantumdef.com", "+1 512 555 0199", "Pune"),
        ]
        customers = {}
        for name, contact, email, phone, city in customers_data:
            res = await db.execute(select(Customer).where(Customer.company_name == name))
            c = res.scalar_one_or_none()
            if not c:
                c = Customer(
                    id=str(uuid4()),
                    company_name=name,
                    contact_person=contact,
                    email=email,
                    phone=phone,
                    city=city,
                    is_active=True,
                )
                db.add(c)
                await db.flush()
            customers[name] = c

        # 2. Materials
        materials_data = [
            ("MAT-SA516-70", "Steel Plate SA516 Gr 70", "SA516 Gr 70", "25mm Thk", "NOS"),
            ("MAT-SA516-DE", "Dish End SA516 Gr 70 2000mm", "SA516 Gr 70", "32mm Thk", "NOS"),
            ("MAT-SS304-NZ", "Nozzle Forged Flange SS304 150#", "SS304", "150mm NB", "NOS"),
            ("MAT-SS316-TS", "Tube Sheet SS316 Forged Disc", "SS316", "50mm Thk", "NOS"),
            ("MAT-SS304-TB", "Seamless Heat Exchanger Tube", "SS304", "25.4mm OD", "MTR"),
            ("MAT-TI64-RG", "Titanium Forged Flange Ring Ti-6Al-4V", "Ti-6Al-4V Gr 5", "500mm OD", "NOS"),
        ]
        from app.modules.masters.models import Unit
        materials = {}
        for code, name, grade, size, unit_sym in materials_data:
            res = await db.execute(select(Material).where(Material.code == code))
            m = res.scalar_one_or_none()
            if not m:
                u_res = await db.execute(select(Unit).where(Unit.symbol == unit_sym))
                u_obj = u_res.scalar_one_or_none()
                if not u_obj:
                    u_obj = Unit(id=str(uuid4()), name=unit_sym, symbol=unit_sym)
                    db.add(u_obj)
                    await db.flush()

                m = Material(
                    id=str(uuid4()),
                    code=code,
                    name=name,
                    grade=grade,
                    size=size,
                    unit_id=u_obj.id,
                    is_active=True,
                )
                db.add(m)
                await db.flush()
            materials[code] = m

        # 3. Sales Orders, Drawings, and BOMs
        demo_orders = [
            {
                "order_number": "SO-2026-0042",
                "customer": "Apex Engineering & Heavy Machinery Ltd",
                "title": "General Arrangement — 5000L Pressure Vessel",
                "product_desc": "Dual Pressure Vessel 5000L ASME Sec VIII - SA516 Gr 70 Plates",
                "qty": 2,
                "amount": 4500000.0,
                "priority": "HIGH",
                "dwg_num": "DWG-SO-2026-0042-GA",
                "dwg_title": "General Arrangement — 5000L Pressure Vessel Blueprint",
                "dwg_rev": "Rev B",
                "bom_items": [
                    ("MAT-SA516-70", "PRT-CYL-01", "Cylinder Main Shell Plate 25mm", 4.0, "NOS", "Normalized plate"),
                    ("MAT-SA516-DE", "PRT-CYL-02", "Dished Head 2000mm OD Crown", 2.0, "NOS", "Formed & 100% UT"),
                    ("MAT-SS304-NZ", "PRT-CYL-03", "Nozzle Flange N1/N2 150# RF", 6.0, "NOS", "ASME B16.5"),
                ],
            },
            {
                "order_number": "SO-2026-0043",
                "customer": "Bharat PetroChem Systems",
                "title": "Shell & Tube Heat Exchanger Type BEM-600",
                "product_desc": "Tube Sheet Layout & Baffle Pitch Shell & Tube Heat Exchanger",
                "qty": 1,
                "amount": 2200000.0,
                "priority": "URGENT",
                "dwg_num": "DWG-SO-2026-0043-TS",
                "dwg_title": "Tube Sheet Layout & Baffle Pitch Diameter",
                "dwg_rev": "Rev A",
                "bom_items": [
                    ("MAT-SS316-TS", "PRT-HEX-01", "Stationary Tube Sheet SS316", 2.0, "NOS", "CNC drilled holes"),
                    ("MAT-SS304-TB", "PRT-HEX-02", "Seamless U-Tubes 19.05mm x 1.65mm", 120.0, "MTR", "Solution annealed"),
                ],
            },
            {
                "order_number": "SO-2026-0044",
                "customer": "Quantum Dynamics Defense Solutions",
                "title": "Precision Aerospace Titanium Hydro-Formed Ring",
                "product_desc": "Ti-6Al-4V Grade 5 Forged Flange Ring with CNC 5-Axis Profiling",
                "qty": 12,
                "amount": 880000.0,
                "priority": "MEDIUM",
                "dwg_num": "DWG-SO-2026-0044-TI",
                "dwg_title": "Titanium Ring CNC 5-Axis Milling Profile Blueprint",
                "dwg_rev": "Rev A",
                "bom_items": [
                    ("MAT-TI64-RG", "PRT-TI-01", "Ti-6Al-4V Grade 5 Forged Flange Ring", 12.0, "NOS", "Vacuum packaged"),
                ],
            },
        ]

        for item in demo_orders:
            cust = customers[item["customer"]]
            so_res = await db.execute(select(SalesOrder).where(SalesOrder.order_number == item["order_number"]))
            so = so_res.scalar_one_or_none()
            if not so:
                so = SalesOrder(
                    id=str(uuid4()),
                    order_number=item["order_number"],
                    sequence_number=int(item["order_number"].split("-")[-1]),
                    customer_id=cust.id,
                    title=item["title"],
                    description=item["product_desc"],
                    quantity=item["qty"],
                    total_amount=item["amount"],
                    status="DESIGN_APPROVED",
                    priority=item["priority"],
                    original_delivery_date=delivery_date,
                    order_date=now,
                    created_at=now,
                )
                db.add(so)
                await db.flush()

            # Drawing
            dwg_res = await db.execute(select(Drawing).where(Drawing.drawing_number == item["dwg_num"]))
            dwg = dwg_res.scalar_one_or_none()
            if not dwg:
                dwg = Drawing(
                    id=str(uuid4()),
                    sales_order_id=so.id,
                    drawing_number=item["dwg_num"],
                    title=item["dwg_title"],
                    description=item["product_desc"],
                    customer_name=cust.company_name,
                    product_description=item["product_desc"],
                    quantity=item["qty"],
                    assigned_to="Marcus Vance (Senior CAD Specialist)",
                    current_revision=item["dwg_rev"],
                    status="Approved",
                    actual_completion_date=now,
                    created_at=now - timedelta(days=2),
                )
                db.add(dwg)
                await db.flush()

                # Revisions
                rev_a = DrawingRevision(
                    id=str(uuid4()),
                    drawing_id=dwg.id,
                    revision_number="Rev A",
                    notes="Cleared for fabrication" if item["dwg_rev"] == "Rev A" else "Nozzle revision required",
                    uploaded_by="Marcus Vance",
                    created_at=now - timedelta(days=2),
                )
                db.add(rev_a)

                if item["dwg_rev"] == "Rev B":
                    rev_b = DrawingRevision(
                        id=str(uuid4()),
                        drawing_id=dwg.id,
                        revision_number="Rev B",
                        notes="Nozzle re-aligned by 45 degrees. Cleared for fabrication.",
                        uploaded_by="Marcus Vance",
                        created_at=now - timedelta(days=1),
                    )
                    db.add(rev_b)

                # Documents
                doc = DesignDocument(
                    id=str(uuid4()),
                    drawing_id=dwg.id,
                    doc_type="GA Drawing",
                    file_name=f"{item['dwg_num']}.dwg",
                    file_size=3450000,
                    revision=item["dwg_rev"],
                    notes="Approved engineering fabrication blueprint.",
                    uploaded_by="Marcus Vance",
                )
                db.add(doc)
            else:
                dwg.status = "Approved"
                dwg.actual_completion_date = now

            # BOM Header
            bom_num = f"BOM-{item['order_number']}"
            bom_res = await db.execute(select(BOMHeader).where(BOMHeader.sales_order_id == so.id))
            bom = bom_res.scalar_one_or_none()
            if not bom:
                bom = BOMHeader(
                    id=str(uuid4()),
                    sales_order_id=so.id,
                    drawing_id=dwg.id,
                    bom_number=bom_num,
                    status="In Preparation",
                    version=1,
                    remarks="Production BOM initialized from Approved CAD drawing.",
                    created_at=now,
                )
                db.add(bom)
                await db.flush()

                for idx, (mat_code, part_no, comp_desc, req_qty, unit, remarks) in enumerate(item["bom_items"], start=1):
                    mat = materials[mat_code]
                    bom_item = BOMItem(
                        id=str(uuid4()),
                        bom_header_id=bom.id,
                        item_number=idx,
                        part_number=part_no,
                        component_description=comp_desc,
                        description=comp_desc,
                        material_id=mat.id,
                        grade=mat.grade,
                        size=mat.size,
                        required_quantity=req_qty,
                        unit=unit,
                        available_stock=0.0,
                        shortage=req_qty,
                        availability_status="SHORTAGE",
                        remarks=remarks,
                    )
                    db.add(bom_item)

            # BOM Task
            task_res = await db.execute(
                select(Task).where(Task.sales_order_id == so.id, Task.task_type == "BOM")
            )
            bom_task = task_res.scalar_one_or_none()
            if not bom_task:
                bom_task = Task(
                    id=str(uuid4()),
                    sales_order_id=so.id,
                    task_type="BOM",
                    stage="BOM Preparation",
                    status="IN_PROGRESS",
                    priority=item["priority"],
                    title=f"BOM Preparation & Hardware Specification for {item['order_number']}",
                    allowed_days=1,
                    target_date=now + timedelta(days=1),
                    created_at=now,
                )
                db.add(bom_task)

        await db.commit()
        print("✔ Seeded demo Sales Orders, Approved Drawings, Revisions, BOMs, and Tasks successfully!")


if __name__ == "__main__":
    asyncio.run(seed())
