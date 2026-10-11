"""
Seed realistic demo data for Module 5: Purchase Department using ASGI AsyncClient.
This ensures all API validations, sequence generators, and audit logs are exercised cleanly.
"""
import asyncio
from datetime import datetime, timedelta, timezone
from httpx import AsyncClient, ASGITransport
from app.main import app


async def seed():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        now = datetime.now(timezone.utc)
        print("Authenticating as superadmin to seed Module 5 demo data...")

        # 1. Login
        login_res = await client.post(
            "/api/v1/auth/login",
            json={"email": "admin@crm.internal", "password": "Admin@123456"},
        )
        if login_res.status_code != 200:
            print("Failed to authenticate:", login_res.text)
            return

        token = login_res.json()["data"]["access_token"]
        client.headers["Authorization"] = f"Bearer {token}"

        print("1. Creating Suppliers...")
        suppliers = [
            {"name": "Tata Steel Tubes Division", "city": "Mumbai", "contact_person": "Amit Deshmukh"},
            {"name": "Jindal Stainless Plates Ltd", "city": "Hisar", "contact_person": "Ravi Jindal"},
            {"name": "Apex Forgings & Flanges Corp", "city": "Pune", "contact_person": "Suresh Nair"},
            {"name": "Special Alloy Metals & Tubes", "city": "Ahmedabad", "contact_person": "Bhavin Shah"},
        ]
        supplier_ids = []
        for s in suppliers:
            res = await client.post("/api/v1/masters/suppliers", json=s)
            if res.status_code in (200, 201):
                supplier_ids.append(res.json()["data"]["id"])
        if len(supplier_ids) < 4:
            s_list = await client.get("/api/v1/masters/suppliers")
            if s_list.status_code == 200:
                supplier_ids = [s["id"] for s in s_list.json()["data"]][:4]

        print("2. Creating Customers...")
        customers = [
            {"company_name": "Reliance Industries Hazira", "contact_person": "K. V. Raman", "city": "Surat"},
            {"company_name": "L&T Hydrocarbon Engineering", "contact_person": "M. K. Menon", "city": "Vadodara"},
            {"company_name": "IOCL Panipat Refinery", "contact_person": "Rajesh Gupta", "city": "Panipat"},
        ]
        customer_ids = []
        for c in customers:
            res = await client.post("/api/v1/customers", json=c)
            if res.status_code in (200, 201):
                customer_ids.append(res.json()["data"]["id"])
        if len(customer_ids) < 3:
            c_list = await client.get("/api/v1/customers")
            if c_list.status_code == 200:
                customer_ids = [c["id"] for c in c_list.json()["data"]][:3]

        print("3. Creating Materials...")
        materials = [
            {"code": "MAT-TUBE-SS316", "name": "Seamless Heat Exchanger Tube", "grade": "SS316L", "size": "19.05mm OD x 2.11mm Thk"},
            {"code": "MAT-FLANGE-A105", "name": "WNRF Pipe Flange 300#", "grade": "ASTM A105", "size": '12" NB Class 300'},
            {"code": "MAT-PLATE-SA516", "name": "Pressure Vessel Steel Plate", "grade": "SA516 Gr 70", "size": "25mm Thk x 2500 x 6000"},
            {"code": "MAT-GASKET-SPW", "name": "Spiral Wound Metallic Gasket", "grade": "SS316 / Graphite", "size": '12" Class 300 Inner/Outer Ring'},
            {"code": "MAT-BOLT-B7", "name": "High Tensile Stud Bolt with Nuts", "grade": "ASTM A193 B7 / 2H", "size": '1-1/8" UNC x 280mm'},
            {"code": "MAT-INCONEL-625", "name": "Inconel 625 Welded Pipe", "grade": "Inconel 625", "size": '4" NB Sch 40S'},
        ]
        material_ids = []
        for m in materials:
            res = await client.post("/api/v1/masters/materials", json=m)
            if res.status_code in (200, 201):
                material_ids.append(res.json()["data"]["id"])
        if len(material_ids) < 6:
            m_list = await client.get("/api/v1/masters/materials")
            if m_list.status_code == 200:
                material_ids = [m["id"] for m in m_list.json()["data"]][:6]

        print("4. Creating Sales Orders...")
        orders_data = [
            {
                "customer_id": customer_ids[0],
                "title": "High Pressure Exchanger Shell Assembly",
                "original_delivery_date": (now - timedelta(days=4)).isoformat(), # DELAYED by 4 days!
                "items": [{"item_number": 1, "description": "Exchanger Assembly", "quantity": 1}],
            },
            {
                "customer_id": customer_ids[1],
                "title": "Distillation Column Tray Section",
                "original_delivery_date": (now + timedelta(days=12)).isoformat(),
                "items": [{"item_number": 1, "description": "Distillation Column Section", "quantity": 1}],
            },
            {
                "customer_id": customer_ids[2],
                "title": "Reactor Cooling Jacket Assembly",
                "original_delivery_date": (now + timedelta(days=20)).isoformat(),
                "items": [{"item_number": 1, "description": "Cooling Jacket", "quantity": 1}],
            },
        ]
        so_ids = []
        for o in orders_data:
            res = await client.post("/api/v1/sales-orders", json=o)
            if res.status_code in (200, 201):
                so_ids.append(res.json()["data"]["id"])

        print("5. Creating Purchase Requirements & Shortages...")
        # PR 1: Delayed items attributed to purchase!
        pr1_res = await client.post(
            "/api/v1/purchase/requirements",
            json={
                "sales_order_id": so_ids[0],
                "required_by_date": (now - timedelta(days=4)).isoformat(),
                "remarks": "Critical BOM shortage from Store Check for Hazira Plant order",
                "items": [
                    {
                        "material_id": material_ids[0],
                        "required_quantity": 240.0,
                        "available_quantity": 60.0,
                        "shortage_quantity": 180.0,
                        "unit": "MTR",
                        "required_by_date": (now - timedelta(days=4)).isoformat(),
                        "supplier_id": supplier_ids[0],
                        "remarks": "Overdue PO followup required with Tata Steel",
                    },
                    {
                        "material_id": material_ids[1],
                        "required_quantity": 8.0,
                        "available_quantity": 0.0,
                        "shortage_quantity": 8.0,
                        "unit": "NOS",
                        "required_by_date": (now - timedelta(days=4)).isoformat(),
                        "supplier_id": supplier_ids[2],
                        "remarks": "Flanges in transit via V-Trans",
                    },
                ],
            },
        )
        pr1 = pr1_res.json()["data"]
        item1_id = pr1["items"][0]["id"]
        item2_id = pr1["items"][1]["id"]

        # Advance status of PR1 items
        await client.put(f"/api/v1/purchase/requirements/items/{item1_id}/status", json={"status": "PO Released", "po_number": "PO-2026-0001", "remarks": "PO Released to Tata Steel Tubes"})
        await client.put(f"/api/v1/purchase/requirements/items/{item2_id}/status", json={"status": "Material In Transit", "po_number": "PO-2026-0002", "remarks": "Shipped via V-Trans consignment #VT-9912"})

        # PR 2: Under bidding / RFQ
        pr2_res = await client.post(
            "/api/v1/purchase/requirements",
            json={
                "sales_order_id": so_ids[1],
                "required_by_date": (now + timedelta(days=12)).isoformat(),
                "remarks": "BOM shortage for Distillation Column",
                "items": [
                    {
                        "material_id": material_ids[2],
                        "required_quantity": 4.0,
                        "available_quantity": 1.0,
                        "shortage_quantity": 3.0,
                        "unit": "NOS",
                        "required_by_date": (now + timedelta(days=12)).isoformat(),
                        "supplier_id": supplier_ids[1],
                    },
                    {
                        "material_id": material_ids[3],
                        "required_quantity": 16.0,
                        "available_quantity": 0.0,
                        "shortage_quantity": 16.0,
                        "unit": "NOS",
                        "required_by_date": (now + timedelta(days=12)).isoformat(),
                    },
                    {
                        "material_id": material_ids[4],
                        "required_quantity": 64.0,
                        "available_quantity": 14.0,
                        "shortage_quantity": 50.0,
                        "unit": "SET",
                        "required_by_date": (now + timedelta(days=8)).isoformat(),
                        "supplier_id": supplier_ids[2],
                    },
                ],
            },
        )
        pr2 = pr2_res.json()["data"]
        item3_id = pr2["items"][0]["id"]
        item4_id = pr2["items"][1]["id"]
        item5_id = pr2["items"][2]["id"]

        await client.put(f"/api/v1/purchase/requirements/items/{item3_id}/status", json={"status": "Quotation Received", "remarks": "Quotation received from Jindal Plates"})
        await client.put(f"/api/v1/purchase/requirements/items/{item4_id}/status", json={"status": "RFQ Sent", "remarks": "RFQ dispatched to 3 suppliers"})
        await client.put(f"/api/v1/purchase/requirements/items/{item5_id}/status", json={"status": "QC/Inspection Pending", "po_number": "PO-2026-0003", "remarks": "Received at inspection bay, pending PMI test"})

        # PR 3: Demonstrating Rejection & Auto-Reopened Requirement!
        pr3_res = await client.post(
            "/api/v1/purchase/requirements",
            json={
                "sales_order_id": so_ids[2],
                "required_by_date": (now + timedelta(days=20)).isoformat(),
                "remarks": "Special alloy items for Reactor Jacket",
                "items": [
                    {
                        "material_id": material_ids[5],
                        "required_quantity": 30.0,
                        "available_quantity": 0.0,
                        "shortage_quantity": 30.0,
                        "unit": "MTR",
                        "required_by_date": (now + timedelta(days=15)).isoformat(),
                        "supplier_id": supplier_ids[3],
                    },
                    {
                        "material_id": material_ids[1],
                        "required_quantity": 4.0,
                        "available_quantity": 0.0,
                        "shortage_quantity": 4.0,
                        "unit": "NOS",
                        "required_by_date": (now + timedelta(days=18)).isoformat(),
                        "supplier_id": supplier_ids[2],
                    },
                ],
            },
        )
        pr3 = pr3_res.json()["data"]
        item6_id = pr3["items"][0]["id"]
        item7_id = pr3["items"][1]["id"]

        # Reject 10 MTR from item 6 -> Auto-reopens requirement!
        await client.post(
            f"/api/v1/purchase/requirements/items/{item6_id}/reject",
            json={
                "rejected_quantity": 10.0,
                "rejection_reason": "Surface pitting defects on inner pipe bore exceeding ASTM B444 tolerance",
                "remarks": "QC Failed at receiving inspection",
            },
        )
        # Accept item 7 (Inwarded into Store stock!)
        await client.put(
            f"/api/v1/purchase/requirements/items/{item7_id}/status",
            json={"status": "Accepted", "remarks": "Inward GRN completed into Store stock"},
        )

        print("6. Creating Purchase Orders (PO)...")
        po1_res = await client.post(
            "/api/v1/purchase/orders",
            json={
                "supplier_id": supplier_ids[0],
                "sales_order_id": so_ids[0],
                "expected_delivery_date": (now - timedelta(days=2)).isoformat(),
                "payment_terms": "Net 30 Days",
                "remarks": "Seamless Tubes for Hazira Exchanger",
                "items": [{"material_id": material_ids[0], "quantity": 180.0, "unit": "MTR", "unit_price": 2138.88}],
            },
        )
        if po1_res.status_code in (200, 201):
            po1_id = po1_res.json()["data"]["id"]
            # Release PO1 (Notifies Store, Planning, Management!)
            await client.post(f"/api/v1/purchase/orders/{po1_id}/release")

        po2_res = await client.post(
            "/api/v1/purchase/orders",
            json={
                "supplier_id": supplier_ids[2],
                "sales_order_id": so_ids[0],
                "expected_delivery_date": (now + timedelta(days=1)).isoformat(),
                "payment_terms": "100% Against Dispatch",
                "remarks": "Class 300 WNRF Flanges",
                "items": [{"material_id": material_ids[1], "quantity": 8.0, "unit": "NOS", "unit_price": 18500.0}],
            },
        )
        if po2_res.status_code in (200, 201):
            po2_id = po2_res.json()["data"]["id"]
            await client.post(f"/api/v1/purchase/orders/{po2_id}/release")

        print("7. Creating Supplier Quotations...")
        await client.post(
            "/api/v1/purchase/quotations",
            json={
                "supplier_id": supplier_ids[1],
                "material_id": material_ids[2],
                "quantity": 3.0,
                "unit_price": 125000.0,
                "delivery_days": 10,
                "validity_days": 30,
                "remarks": "Ex-Works Hisar with UT inspection guarantee",
            },
        )
        await client.post(
            "/api/v1/purchase/quotations",
            json={
                "supplier_id": supplier_ids[0],
                "material_id": material_ids[2],
                "quantity": 3.0,
                "unit_price": 132000.0,
                "delivery_days": 7,
                "validity_days": 15,
                "remarks": "Faster 7-day express delivery timeline",
            },
        )

        print("✔ Module 5 demo data seeded completely via API!")


if __name__ == "__main__":
    asyncio.run(seed())
