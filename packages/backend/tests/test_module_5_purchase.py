"""
Tests for Module 5: Purchase Department
- Automated PR creation & linking to Sales Order
- 16-field shortage dashboard & Delay calculation attributed to Purchase
- 10-stage Purchase Status lifecycle
- PO creation, release, and notification dispatch to Store/Planning/Management
- Purchase → Inward → Store receipt and stock ledger update
- Rejection auto-reopening requirement for rejected quantity
- Comprehensive CRUD & Audit logs maintenance
"""

from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_purchase_requirement_and_shortage_fields(client: AsyncClient):
    """
    Verify auto-generated PR number, linking to SO, and all 16 dashboard fields.
    """
    now = datetime.now(timezone.utc)
    delivery_date = (now + timedelta(days=10)).isoformat()

    # 1. Setup Customer & Materials
    cust_res = await client.post(
        "/api/v1/customers",
        json={"company_name": "Module 5 Customer Ltd", "contact_person": "Vikram Patel", "city": "Ahmedabad"},
    )
    cust_id = cust_res.json()["data"]["id"]

    mat_res = await client.post(
        "/api/v1/masters/materials",
        json={"code": "MAT-M5-01", "name": "Titanium Pipe Grade 2", "grade": "Gr 2", "size": "50mm NB Sch 40"},
    )
    mat_id = mat_res.json()["data"]["id"]

    # 2. Setup Sales Order
    so_res = await client.post(
        "/api/v1/sales-orders",
        json={
            "customer_id": cust_id,
            "title": "Module 5 Titanium Equipment Order",
            "original_delivery_date": delivery_date,
            "items": [{"item_number": 1, "description": "Titanium Exchanger", "quantity": 1}],
        },
    )
    order_id = so_res.json()["data"]["id"]

    # 3. Create Drawing & Approve
    dwg_res = await client.post(
        "/api/v1/design/drawings",
        json={"sales_order_id": order_id, "drawing_number": f"DWG-M5-{order_id[:8]}", "title": "M5 Exchanger Drawing"},
    )
    rev_id = dwg_res.json()["data"]["revisions"][0]["id"]
    await client.post(
        f"/api/v1/design/revisions/{rev_id}/approval",
        json={"action": "APPROVED", "comments": "Approved for Production"},
    )

    # 4. Create BOM with Shortage
    bom_res = await client.post(
        "/api/v1/bom",
        json={
            "sales_order_id": order_id,
            "items": [{
                "item_number": 1,
                "part_number": "P-PIPE-01",
                "component_description": "Pipe 50mm NB",
                "material_id": mat_id,
                "required_quantity": 25.0,
                "unit": "MTR",
            }],
        },
    )
    bom_id = bom_res.json()["data"]["id"]
    await client.post(f"/api/v1/bom/{bom_id}/complete")

    # 5. Run Store Check & Trigger PR Creation from Store Shortage
    sc_res = await client.post(f"/api/v1/inventory/store-check/{bom_id}")
    sc_id = sc_res.json()["data"]["id"]

    pr_create_res = await client.post(f"/api/v1/inventory/store-check/{sc_id}/create-pr")
    assert pr_create_res.status_code == 200
    prs = pr_create_res.json()["data"]
    assert len(prs) >= 1
    pr = prs[0]

    # Verify PR number is auto-generated
    assert pr["pr_number"] is not None
    assert pr["pr_number"].startswith("PR-")
    assert pr["sales_order_id"] == order_id

    # 6. Verify Purchase Dashboard & 16 Required Fields
    shortages_res = await client.get("/api/v1/purchase/shortages")
    assert shortages_res.status_code == 200
    shortages_data = shortages_res.json()["data"]
    assert len(shortages_data) >= 1

    target = next((s for s in shortages_data if s["material_id"] == mat_id), None)
    assert target is not None

    # Check 16 specification fields
    assert "pr_number" in target and target["pr_number"].startswith("PR-")
    assert "sales_order_number" in target
    assert "customer_name" in target
    assert target["material_name"] == "Titanium Pipe Grade 2"
    assert target["material_grade"] == "Gr 2"
    assert target["material_size"] == "50mm NB Sch 40"
    assert target["required_quantity"] == 25.0
    assert target["available_quantity"] == 0.0
    assert target["shortage_quantity"] == 25.0
    assert "required_by_date" in target
    assert "supplier_name" in target
    assert "po_number" in target
    assert "po_date" in target
    assert "expected_inward_date" in target
    assert "actual_inward_date" in target
    assert target["status"] == "Purchase Required"


@pytest.mark.asyncio
async def test_delay_measurement_attributed_to_purchase(client: AsyncClient):
    """
    Verify delay is measured against Required By Date and attributed to Purchase.
    """
    now = datetime.now(timezone.utc)
    past_required_by = (now - timedelta(days=5)).isoformat()

    # Create customer, material, sales order
    cust_res = await client.post(
        "/api/v1/customers",
        json={"company_name": "Delay Test Corp", "contact_person": "Arun Kumar", "city": "Delhi"},
    )
    cust_id = cust_res.json()["data"]["id"]

    mat_res = await client.post(
        "/api/v1/masters/materials",
        json={"code": "MAT-DELAY-01", "name": "Overdue Inconel Plate", "grade": "Inconel 625", "size": "12mm Thk"},
    )
    mat_id = mat_res.json()["data"]["id"]

    so_res = await client.post(
        "/api/v1/sales-orders",
        json={
            "customer_id": cust_id,
            "title": "Overdue Order",
            "original_delivery_date": past_required_by,
            "items": [{"item_number": 1, "description": "Overdue Plate", "quantity": 1}],
        },
    )
    order_id = so_res.json()["data"]["id"]

    # Create PR with past required_by_date
    pr_res = await client.post(
        "/api/v1/purchase/requirements",
        json={
            "sales_order_id": order_id,
            "required_by_date": past_required_by,
            "remarks": "Urgent procurement needed",
            "items": [{
                "material_id": mat_id,
                "required_quantity": 10.0,
                "available_quantity": 0.0,
                "shortage_quantity": 10.0,
                "unit": "NOS",
                "required_by_date": past_required_by,
            }],
        },
    )
    assert pr_res.status_code == 201
    pr_data = pr_res.json()["data"]
    item_id = pr_data["items"][0]["id"]

    # Check dashboard delay calculation
    shortages_res = await client.get("/api/v1/purchase/shortages")
    assert shortages_res.status_code == 200
    target = next((s for s in shortages_res.json()["data"] if s["id"] == item_id), None)
    assert target is not None
    assert target["is_delayed"] is True
    assert target["delay_days"] >= 5


@pytest.mark.asyncio
async def test_po_creation_release_and_notifications(client: AsyncClient):
    """
    Verify creating PO, releasing PO notifies Store, Production Planning, and Management.
    """
    now = datetime.now(timezone.utc)

    # 1. Setup Supplier & Material
    supp_res = await client.post(
        "/api/v1/masters/suppliers",
        json={"code": "SUPP-M5-01", "name": "Apex Alloy Suppliers", "city": "Mumbai"},
    )
    supp_id = supp_res.json()["data"]["id"]

    mat_res = await client.post(
        "/api/v1/masters/materials",
        json={"code": "MAT-PO-01", "name": "Monel 400 Bar", "grade": "Monel 400", "size": "30mm Dia"},
    )
    mat_id = mat_res.json()["data"]["id"]

    # 2. Create PO
    po_res = await client.post(
        "/api/v1/purchase/orders",
        json={
            "supplier_id": supp_id,
            "expected_delivery_date": (now + timedelta(days=7)).isoformat(),
            "payment_terms": "Net 30 Days",
            "remarks": "PO for Monel bars",
            "items": [{
                "material_id": mat_id,
                "quantity": 15.0,
                "unit": "MTR",
                "unit_price": 2500.0,
                "remarks": "Standard delivery",
            }],
        },
    )
    assert po_res.status_code == 201
    po = po_res.json()["data"]
    po_id = po["id"]
    assert po["po_number"].startswith("PO-")
    assert po["status"] == "PO_PENDING"
    assert po["total_amount"] == 37500.0

    # 3. Release PO -> triggers business rule 3: notifies Store, Planning, Management
    rel_res = await client.post(f"/api/v1/purchase/orders/{po_id}/release")
    assert rel_res.status_code == 200
    assert rel_res.json()["data"]["status"] == "PO_RELEASED"

    # Check notification dispatched
    notifs_res = await client.get("/api/v1/notifications")
    assert notifs_res.status_code == 200
    notifs = notifs_res.json()["data"]
    po_notifs = [n for n in notifs if po["po_number"] in n["title"]]
    assert len(po_notifs) >= 1
    assert "PO Released" in po_notifs[0]["title"]


@pytest.mark.asyncio
async def test_material_received_inward_to_store(client: AsyncClient):
    """
    Verify Output / Next Step: Material Received → Purchase → Inward → Store.
    Creates MaterialReceipt (GRN) and StockLedger INWARD transaction.
    """
    now = datetime.now(timezone.utc)

    supp_res = await client.post(
        "/api/v1/masters/suppliers",
        json={"code": "SUPP-INWARD-01", "name": "Global Pipes Ltd", "city": "Pune"},
    )
    supp_id = supp_res.json()["data"]["id"]

    mat_res = await client.post(
        "/api/v1/masters/materials",
        json={"code": "MAT-INW-01", "name": "Copper Nickel Tube", "grade": "CuNi 90/10", "size": "19mm OD"},
    )
    mat_id = mat_res.json()["data"]["id"]

    po_res = await client.post(
        "/api/v1/purchase/orders",
        json={
            "supplier_id": supp_id,
            "items": [{"material_id": mat_id, "quantity": 50.0, "unit_price": 500.0}],
        },
    )
    po_id = po_res.json()["data"]["id"]

    # Release PO
    await client.post(f"/api/v1/purchase/orders/{po_id}/release")

    # Inward PO
    inward_res = await client.post(
        f"/api/v1/purchase/orders/{po_id}/inward",
        json={
            "batch_number": "BATCH-CUNI-999",
            "invoice_number": "INV-2026-888",
            "remarks": "Received in good condition",
        },
    )
    assert inward_res.status_code == 200
    assert inward_res.json()["data"]["status"] == "RECEIVED"

    # Verify Stock Ledger has INWARD entry
    ledger_res = await client.get(f"/api/v1/inventory/ledger?material_id={mat_id}")
    assert ledger_res.status_code == 200
    entries = ledger_res.json()["data"]
    inward_entries = [e for e in entries if e["transaction_type"] == "INWARD" and e["reference_id"] == po_id]
    assert len(inward_entries) >= 1
    assert inward_entries[0]["quantity"] == 50.0


@pytest.mark.asyncio
async def test_rejected_material_reopens_requirement(client: AsyncClient):
    """
    Business Rule 4: Rejected material re-opens the requirement for the rejected quantity.
    """
    now = datetime.now(timezone.utc)

    # Setup customer and material
    cust_res = await client.post(
        "/api/v1/customers",
        json={"company_name": "QC Test Ltd", "contact_person": "Pooja Roy", "city": "Vadodara"},
    )
    cust_id = cust_res.json()["data"]["id"]

    mat_res = await client.post(
        "/api/v1/masters/materials",
        json={"code": "MAT-REJ-01", "name": "Alloy 20 Gasket", "grade": "Alloy 20", "size": "DN50 PN16"},
    )
    mat_id = mat_res.json()["data"]["id"]

    so_res = await client.post(
        "/api/v1/sales-orders",
        json={
            "customer_id": cust_id,
            "title": "Gasket Assembly Order",
            "original_delivery_date": (now + timedelta(days=15)).isoformat(),
            "items": [{"item_number": 1, "description": "Gasket Item", "quantity": 1}],
        },
    )
    assert so_res.status_code == 201
    order_id = so_res.json()["data"]["id"]

    # Create PR
    pr_res = await client.post(
        "/api/v1/purchase/requirements",
        json={
            "sales_order_id": order_id,
            "items": [{
                "material_id": mat_id,
                "required_quantity": 20.0,
                "shortage_quantity": 20.0,
                "unit": "NOS",
            }],
        },
    )
    pr_data = pr_res.json()["data"]
    item_id = pr_data["items"][0]["id"]
    pr_id = pr_data["id"]

    # Verify that missing remarks fails with 422 Unprocessable Entity
    fail_res = await client.put(f"/api/v1/purchase/requirements/items/{item_id}/status", json={"status": "Material Received"})
    assert fail_res.status_code == 422

    # Progress item through lifecycle to QC/Inspection Pending with mandatory remarks
    await client.put(f"/api/v1/purchase/requirements/items/{item_id}/status", json={"status": "Material Received", "remarks": "Goods arrived at unloading bay"})
    await client.put(f"/api/v1/purchase/requirements/items/{item_id}/status", json={"status": "QC/Inspection Pending", "remarks": "Moved to QC holding zone"})

    # Reject 8 units out of 20
    reject_res = await client.post(
        f"/api/v1/purchase/requirements/items/{item_id}/reject",
        json={
            "rejected_quantity": 8.0,
            "rejection_reason": "Dimensions out of tolerance in thickness measurement",
            "remarks": "QC Failed at receiving inspection",
        },
    )
    assert reject_res.status_code == 200
    rejected_item = reject_res.json()["data"]
    assert rejected_item["status"] == "Rejected"
    assert rejected_item["rejected_quantity"] == 8.0

    # Verify that a new re-opened requirement item was created for the rejected 8 units!
    pr_updated_res = await client.get(f"/api/v1/purchase/requirements/{pr_id}")
    assert pr_updated_res.status_code == 200
    updated_items = pr_updated_res.json()["data"]["items"]

    # Should have 2 items now: original rejected item and reopened item
    reopened_item = next((i for i in updated_items if i.get("reopened_from_item_id") == item_id), None)
    assert reopened_item is not None
    assert reopened_item["required_quantity"] == 8.0
    assert reopened_item["shortage_quantity"] == 8.0
    assert reopened_item["status"] == "Purchase Required"
    assert "Re-opened requirement due to QC rejection" in reopened_item["remarks"]


@pytest.mark.asyncio
async def test_purchase_crud_and_audit_logs(client: AsyncClient):
    """
    Verify complete CRUD operations (Create, Read, Update, Delete) and Audit Logs trail.
    """
    cust_res = await client.post(
        "/api/v1/customers",
        json={"company_name": "Audit Customer Corp", "contact_person": "Sunil Sharma", "city": "Jaipur"},
    )
    cust_id = cust_res.json()["data"]["id"]

    mat_res = await client.post(
        "/api/v1/masters/materials",
        json={"code": "MAT-AUDIT-01", "name": "SS316 Hex Bolt", "grade": "SS316", "size": "M16 x 65mm"},
    )
    mat_id = mat_res.json()["data"]["id"]

    now = datetime.now(timezone.utc)
    so_res = await client.post(
        "/api/v1/sales-orders",
        json={
            "customer_id": cust_id,
            "title": "Audit Order",
            "original_delivery_date": (now + timedelta(days=15)).isoformat(),
            "items": [{"item_number": 1, "description": "Hex Bolt Item", "quantity": 1}],
        },
    )
    assert so_res.status_code == 201
    order_id = so_res.json()["data"]["id"]

    # 1. CREATE PR
    pr_res = await client.post(
        "/api/v1/purchase/requirements",
        json={
            "sales_order_id": order_id,
            "remarks": "Initial PR remarks",
            "items": [{"material_id": mat_id, "required_quantity": 100.0, "unit": "NOS"}],
        },
    )
    assert pr_res.status_code == 201
    pr_id = pr_res.json()["data"]["id"]
    item_id = pr_res.json()["data"]["items"][0]["id"]

    # 2. READ PR
    get_res = await client.get(f"/api/v1/purchase/requirements/{pr_id}")
    assert get_res.status_code == 200
    assert get_res.json()["data"]["id"] == pr_id

    # 3. UPDATE PR & Item
    update_pr_res = await client.put(
        f"/api/v1/purchase/requirements/{pr_id}",
        json={"remarks": "Updated PR remarks by Manager"},
    )
    assert update_pr_res.status_code == 200
    assert update_pr_res.json()["data"]["remarks"] == "Updated PR remarks by Manager"

    update_item_res = await client.put(
        f"/api/v1/purchase/requirements/items/{item_id}",
        json={"required_quantity": 120.0, "remarks": "Updated item quantity to 120"},
    )
    assert update_item_res.status_code == 200
    assert update_item_res.json()["data"]["required_quantity"] == 120.0

    # 4. Status Transition through 10-status cycle
    transitions = [
        "RFQ Sent",
        "Quotation Received",
        "PO Pending",
        "PO Released",
        "Material In Transit",
    ]
    for st in transitions:
        status_res = await client.put(
            f"/api/v1/purchase/requirements/items/{item_id}/status",
            json={"status": st, "remarks": f"Transitioned to {st}"},
        )
        assert status_res.status_code == 200
        assert status_res.json()["data"]["status"] == st

    # 5. Check Audit Logs
    audit_res = await client.get("/api/v1/purchase/audit-logs")
    assert audit_res.status_code == 200
    logs = audit_res.json()["data"]
    assert len(logs) >= 3

    # 6. DELETE PR
    del_res = await client.delete(f"/api/v1/purchase/requirements/{pr_id}")
    assert del_res.status_code == 200
    assert del_res.json()["data"]["deleted"] is True
