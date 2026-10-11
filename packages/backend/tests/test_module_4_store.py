"""
Tests for Module 4: Store Department - Material Availability & Purchase Requirements
"""

from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_store_check_availability_calculation(client: AsyncClient):
    """Verify AVAILABLE / PARTIALLY_AVAILABLE / NOT_AVAILABLE statuses."""
    now = datetime.now(timezone.utc)
    delivery_date = (now + timedelta(days=20)).isoformat()

    # 1. Setup Customer & Materials
    cust_res = await client.post(
        "/api/v1/customers",
        json={"company_name": "Store Test Corp", "contact_person": "Store Contact", "city": "Pune"},
    )
    cust_id = cust_res.json()["data"]["id"]

    # Material with stock (will be available)
    mat_avail_res = await client.post(
        "/api/v1/masters/materials",
        json={"code": "MAT-AVAIL-01", "name": "Available Steel", "grade": "SA516 Gr 70", "size": "10mm Thk"},
    )
    mat_avail_id = mat_avail_res.json()["data"]["id"]

    # Material without stock (not available)
    mat_short_res = await client.post(
        "/api/v1/masters/materials",
        json={"code": "MAT-SHORT-01", "name": "Shortage Steel", "grade": "SA516 Gr 70", "size": "20mm Thk"},
    )
    mat_short_id = mat_short_res.json()["data"]["id"]

    # Add stock for available material via receipt
    receipt_res = await client.post(
        "/api/v1/inventory/receipts",
        json={"material_id": mat_avail_id, "quantity": 100, "unit": "NOS", "remarks": "Initial stock"},
    )
    assert receipt_res.status_code in (200, 201)

    # 2. Sales Order
    so_res = await client.post(
        "/api/v1/sales-orders",
        json={
            "customer_id": cust_id,
            "title": "Store Check Test Order",
            "original_delivery_date": delivery_date,
            "items": [{"item_number": 1, "description": "Test Item", "quantity": 1}],
        },
    )
    order_id = so_res.json()["data"]["id"]

    # 3. Create Drawing & Approve to trigger BOM task
    dwg_res = await client.post(
        "/api/v1/design/drawings",
        json={
            "sales_order_id": order_id,
            "drawing_number": f"DWG-STORE-{order_id[:8]}",
            "title": "Store Check Test Drawing",
        },
    )
    dwg_id = dwg_res.json()["data"]["id"]
    rev_id = dwg_res.json()["data"]["revisions"][0]["id"]

    appr_res = await client.post(
        f"/api/v1/design/revisions/{rev_id}/approval",
        json={"action": "APPROVED", "comments": "Approved for BOM"},
    )
    assert appr_res.status_code == 200

    # 4. Create BOM with two items - one available, one not
    bom_res = await client.post(
        "/api/v1/bom",
        json={
            "sales_order_id": order_id,
            "items": [
                {
                    "item_number": 1,
                    "part_number": "PRT-AVAIL-01",
                    "component_description": "Available Part",
                    "material_id": mat_avail_id,
                    "grade": "SA516 Gr 70",
                    "size": "10mm Thk",
                    "required_quantity": 10.0,
                    "unit": "NOS",
                },
                {
                    "item_number": 2,
                    "part_number": "PRT-SHORT-01",
                    "component_description": "Shortage Part",
                    "material_id": mat_short_id,
                    "grade": "SA516 Gr 70",
                    "size": "20mm Thk",
                    "required_quantity": 5.0,
                    "unit": "NOS",
                },
            ],
        },
    )
    assert bom_res.status_code in (200, 201)
    bom_data = bom_res.json()["data"]
    bom_id = bom_data["id"]

    # 5. Complete BOM to trigger Store Check
    complete_res = await client.post(f"/api/v1/bom/{bom_id}/complete")
    assert complete_res.status_code == 200
    assert complete_res.json()["data"]["status"] == "Completed"

    # 6. Run Store Check
    store_check_res = await client.post(f"/api/v1/inventory/store-check/{bom_id}")
    assert store_check_res.status_code == 200
    sc_data = store_check_res.json()["data"]
    store_check_id = sc_data["id"]
    assert len(sc_data["items"]) == 2

    # Verify availability statuses
    avail_item = next(i for i in sc_data["items"] if i["material_id"] == mat_avail_id)
    short_item = next(i for i in sc_data["items"] if i["material_id"] == mat_short_id)

    assert avail_item["availability_status"] == "AVAILABLE"
    assert avail_item["shortage_quantity"] == 0.0
    assert avail_item["free_stock"] >= 10.0

    assert short_item["availability_status"] == "NOT_AVAILABLE"
    assert short_item["shortage_quantity"] == 5.0
    assert short_item["free_stock"] == 0.0


@pytest.mark.asyncio
async def test_reserve_available_items(client: AsyncClient):
    """Verify reservation created for available items, ledger entry type=RESERVE."""
    now = datetime.now(timezone.utc)
    delivery_date = (now + timedelta(days=20)).isoformat()

    cust_res = await client.post(
        "/api/v1/customers",
        json={"company_name": "Reserve Test Corp", "contact_person": "Reserve Contact", "city": "Mumbai"},
    )
    cust_id = cust_res.json()["data"]["id"]

    mat_res = await client.post(
        "/api/v1/masters/materials",
        json={"code": "MAT-RES-01", "name": "Reserve Steel", "grade": "SA516 Gr 70", "size": "15mm Thk"},
    )
    mat_id = mat_res.json()["data"]["id"]

    # Add stock
    await client.post(
        "/api/v1/inventory/receipts",
        json={"material_id": mat_id, "quantity": 50, "unit": "NOS"},
    )

    so_res = await client.post(
        "/api/v1/sales-orders",
        json={
            "customer_id": cust_id,
            "title": "Reserve Test Order",
            "original_delivery_date": delivery_date,
            "items": [{"item_number": 1, "description": "Test", "quantity": 1}],
        },
    )
    order_id = so_res.json()["data"]["id"]

    dwg_res = await client.post(
        "/api/v1/design/drawings",
        json={"sales_order_id": order_id, "drawing_number": f"DWG-RES-{order_id[:8]}", "title": "Reserve Test"},
    )
    dwg_id = dwg_res.json()["data"]["id"]
    rev_id = dwg_res.json()["data"]["revisions"][0]["id"]

    await client.post(
        f"/api/v1/design/revisions/{rev_id}/approval",
        json={"action": "APPROVED", "comments": "Approved"},
    )

    bom_res = await client.post(
        "/api/v1/bom",
        json={
            "sales_order_id": order_id,
            "items": [{
                "item_number": 1,
                "material_id": mat_id,
                "required_quantity": 10.0,
                "unit": "NOS",
            }],
        },
    )
    bom_id = bom_res.json()["data"]["id"]

    await client.post(f"/api/v1/bom/{bom_id}/complete")

    store_check_res = await client.post(f"/api/v1/inventory/store-check/{bom_id}")
    store_check_id = store_check_res.json()["data"]["id"]

    # Reserve materials
    reserve_res = await client.post(f"/api/v1/inventory/store-check/{store_check_id}/reserve")
    assert reserve_res.status_code == 200
    sc_data = reserve_res.json()["data"]
    assert sc_data["status"] == "COMPLETED"

    # Verify reservation created
    reservation_id = sc_data["items"][0]["reservation_id"]
    assert reservation_id is not None

    # Verify ledger entry type=RESERVE
    ledger_res = await client.get(f"/api/v1/inventory/ledger?material_id={mat_id}")
    assert ledger_res.status_code == 200
    ledger_items = ledger_res.json()["data"]
    reserve_entries = [e for e in ledger_items if e["transaction_type"] == "RESERVE"]
    assert len(reserve_entries) >= 1
    assert reserve_entries[0]["quantity"] == 10.0


@pytest.mark.asyncio
async def test_purchase_requirement_for_shortage(client: AsyncClient):
    """Verify PR created for NOT_AVAILABLE (full qty) and PARTIALLY_AVAILABLE (shortage only)."""
    now = datetime.now(timezone.utc)
    delivery_date = (now + timedelta(days=20)).isoformat()

    cust_res = await client.post(
        "/api/v1/customers",
        json={"company_name": "PR Test Corp", "contact_person": "PR Contact", "city": "Delhi"},
    )
    cust_id = cust_res.json()["data"]["id"]

    # Material with partial stock (10 in stock, need 25)
    mat_partial_res = await client.post(
        "/api/v1/masters/materials",
        json={"code": "MAT-PART-01", "name": "Partial Steel", "grade": "SA516 Gr 70", "size": "12mm Thk"},
    )
    mat_partial_id = mat_partial_res.json()["data"]["id"]

    # Material with zero stock
    mat_zero_res = await client.post(
        "/api/v1/masters/materials",
        json={"code": "MAT-ZERO-01", "name": "Zero Steel", "grade": "SA516 Gr 70", "size": "8mm Thk"},
    )
    mat_zero_id = mat_zero_res.json()["data"]["id"]

    # Add partial stock
    await client.post(
        "/api/v1/inventory/receipts",
        json={"material_id": mat_partial_id, "quantity": 10, "unit": "NOS"},
    )

    so_res = await client.post(
        "/api/v1/sales-orders",
        json={
            "customer_id": cust_id,
            "title": "PR Test Order",
            "original_delivery_date": delivery_date,
            "items": [{"item_number": 1, "description": "Test", "quantity": 1}],
        },
    )
    order_id = so_res.json()["data"]["id"]

    dwg_res = await client.post(
        "/api/v1/design/drawings",
        json={"sales_order_id": order_id, "drawing_number": f"DWG-PR-{order_id[:8]}", "title": "PR Test"},
    )
    dwg_id = dwg_res.json()["data"]["id"]
    rev_id = dwg_res.json()["data"]["revisions"][0]["id"]

    await client.post(
        f"/api/v1/design/revisions/{rev_id}/approval",
        json={"action": "APPROVED", "comments": "Approved"},
    )

    bom_res = await client.post(
        "/api/v1/bom",
        json={
            "sales_order_id": order_id,
            "items": [
                {
                    "item_number": 1,
                    "material_id": mat_partial_id,
                    "required_quantity": 25.0,
                    "unit": "NOS",
                },
                {
                    "item_number": 2,
                    "material_id": mat_zero_id,
                    "required_quantity": 15.0,
                    "unit": "NOS",
                },
            ],
        },
    )
    bom_id = bom_res.json()["data"]["id"]

    await client.post(f"/api/v1/bom/{bom_id}/complete")

    store_check_res = await client.post(f"/api/v1/inventory/store-check/{bom_id}")
    store_check_id = store_check_res.json()["data"]["id"]

    # Create PR
    pr_res = await client.post(f"/api/v1/inventory/store-check/{store_check_id}/create-pr")
    assert pr_res.status_code == 200
    pr_data = pr_res.json()["data"]
    assert len(pr_data) == 1
    pr = pr_data[0]
    assert pr["status"] == "OPEN"
    assert len(pr["items"]) == 2

    # Verify PR quantities
    partial_pr_item = next(i for i in pr["items"] if i["material_id"] == mat_partial_id)
    zero_pr_item = next(i for i in pr["items"] if i["material_id"] == mat_zero_id)

    # Partial: shortage = 25 - 10 = 15
    assert partial_pr_item["required_quantity"] == 15.0
    # Zero: shortage = 15 - 0 = 15
    assert zero_pr_item["required_quantity"] == 15.0

    # Verify SO status changed to PURCHASE_PENDING
    so_check = await client.get(f"/api/v1/sales-orders/{order_id}")
    assert so_check.json()["data"]["status"] == "PURCHASE_PENDING"


@pytest.mark.asyncio
async def test_all_materials_ready_triggers_planning(client: AsyncClient):
    """When all items available, SO status -> MATERIAL_READY, Planning task created."""
    now = datetime.now(timezone.utc)
    delivery_date = (now + timedelta(days=20)).isoformat()

    cust_res = await client.post(
        "/api/v1/customers",
        json={"company_name": "Planning Test Corp", "contact_person": "Plan Contact", "city": "Chennai"},
    )
    cust_id = cust_res.json()["data"]["id"]

    mat_res = await client.post(
        "/api/v1/masters/materials",
        json={"code": "MAT-PLAN-01", "name": "Planning Steel", "grade": "SA516 Gr 70", "size": "5mm Thk"},
    )
    mat_id = mat_res.json()["data"]["id"]

    # Add sufficient stock
    await client.post(
        "/api/v1/inventory/receipts",
        json={"material_id": mat_id, "quantity": 100, "unit": "NOS"},
    )

    so_res = await client.post(
        "/api/v1/sales-orders",
        json={
            "customer_id": cust_id,
            "title": "Planning Test Order",
            "original_delivery_date": delivery_date,
            "items": [{"item_number": 1, "description": "Test", "quantity": 1}],
        },
    )
    order_id = so_res.json()["data"]["id"]

    dwg_res = await client.post(
        "/api/v1/design/drawings",
        json={"sales_order_id": order_id, "drawing_number": f"DWG-PLAN-{order_id[:8]}", "title": "Planning Test"},
    )
    dwg_id = dwg_res.json()["data"]["id"]
    rev_id = dwg_res.json()["data"]["revisions"][0]["id"]

    await client.post(
        f"/api/v1/design/revisions/{rev_id}/approval",
        json={"action": "APPROVED", "comments": "Approved"},
    )

    bom_res = await client.post(
        "/api/v1/bom",
        json={
            "sales_order_id": order_id,
            "items": [{
                "item_number": 1,
                "material_id": mat_id,
                "required_quantity": 10.0,
                "unit": "NOS",
            }],
        },
    )
    bom_id = bom_res.json()["data"]["id"]

    await client.post(f"/api/v1/bom/{bom_id}/complete")

    store_check_res = await client.post(f"/api/v1/inventory/store-check/{bom_id}")
    store_check_id = store_check_res.json()["data"]["id"]

    # Complete store check (reserves + creates PR if needed + checks all ready)
    complete_res = await client.post(f"/api/v1/inventory/store-check/{store_check_id}/complete")
    assert complete_res.status_code == 200
    sc_data = complete_res.json()["data"]
    assert sc_data["status"] == "COMPLETED"

    # Verify SO status is MATERIAL_READY (no shortage, so no PR created)
    so_check = await client.get(f"/api/v1/sales-orders/{order_id}")
    assert so_check.json()["data"]["status"] == "MATERIAL_READY"

    # Verify Planning task was created
    tasks_res = await client.get(f"/api/v1/tasks?sales_order_id={order_id}&task_type=PLANNING")
    assert tasks_res.status_code == 200
    planning_tasks = tasks_res.json()["data"]
    assert len(planning_tasks) >= 1
    assert planning_tasks[0]["task_type"] == "PLANNING"
    assert planning_tasks[0]["stage"] == "Production Planning"


@pytest.mark.asyncio
async def test_partial_availability_creates_pr_for_shortage_only(client: AsyncClient):
    """Partially Available items create Purchase Requirement for the shortage portion only."""
    now = datetime.now(timezone.utc)
    delivery_date = (now + timedelta(days=20)).isoformat()

    cust_res = await client.post(
        "/api/v1/customers",
        json={"company_name": "Partial Test Corp", "contact_person": "Partial Contact", "city": "Kolkata"},
    )
    cust_id = cust_res.json()["data"]["id"]

    mat_res = await client.post(
        "/api/v1/masters/materials",
        json={"code": "MAT-PARTIAL-01", "name": "Partial Steel 2", "grade": "SA516 Gr 70", "size": "6mm Thk"},
    )
    mat_id = mat_res.json()["data"]["id"]

    # Add 8 units stock, BOM needs 20
    await client.post(
        "/api/v1/inventory/receipts",
        json={"material_id": mat_id, "quantity": 8, "unit": "NOS"},
    )

    so_res = await client.post(
        "/api/v1/sales-orders",
        json={
            "customer_id": cust_id,
            "title": "Partial Availability Test",
            "original_delivery_date": delivery_date,
            "items": [{"item_number": 1, "description": "Test", "quantity": 1}],
        },
    )
    order_id = so_res.json()["data"]["id"]

    dwg_res = await client.post(
        "/api/v1/design/drawings",
        json={"sales_order_id": order_id, "drawing_number": f"DWG-PART-{order_id[:8]}", "title": "Partial Test"},
    )
    dwg_id = dwg_res.json()["data"]["id"]
    rev_id = dwg_res.json()["data"]["revisions"][0]["id"]

    await client.post(
        f"/api/v1/design/revisions/{rev_id}/approval",
        json={"action": "APPROVED", "comments": "Approved"},
    )

    bom_res = await client.post(
        "/api/v1/bom",
        json={
            "sales_order_id": order_id,
            "items": [{
                "item_number": 1,
                "material_id": mat_id,
                "required_quantity": 20.0,
                "unit": "NOS",
            }],
        },
    )
    bom_id = bom_res.json()["data"]["id"]

    await client.post(f"/api/v1/bom/{bom_id}/complete")

    store_check_res = await client.post(f"/api/v1/inventory/store-check/{bom_id}")
    store_check_id = store_check_res.json()["data"]["id"]

    # Verify item status is PARTIALLY_AVAILABLE
    sc_data = store_check_res.json()["data"]
    assert sc_data["items"][0]["availability_status"] == "PARTIALLY_AVAILABLE"
    assert sc_data["items"][0]["free_stock"] == 8.0
    assert sc_data["items"][0]["shortage_quantity"] == 12.0

    # Reserve (will reserve 8 available units)
    await client.post(f"/api/v1/inventory/store-check/{store_check_id}/reserve")

    # Create PR (should be for shortage 12 only)
    pr_res = await client.post(f"/api/v1/inventory/store-check/{store_check_id}/create-pr")
    pr_data = pr_res.json()["data"][0]
    pr_item = pr_data["items"][0]
    assert pr_item["required_quantity"] == 12.0  # Shortage only, not full 20


@pytest.mark.asyncio
async def test_store_check_crud_and_audit_logs(client: AsyncClient):
    """Verify Create, Edit, Update, Delete, and Audit Log trail for Store Check."""
    now = datetime.now(timezone.utc)
    delivery_date = (now + timedelta(days=20)).isoformat()

    cust_res = await client.post(
        "/api/v1/customers",
        json={"company_name": "Audit Test Corp", "contact_person": "Audit Contact", "city": "Noida"},
    )
    cust_id = cust_res.json()["data"]["id"]

    mat_res = await client.post(
        "/api/v1/masters/materials",
        json={"code": "MAT-AUDIT-01", "name": "Audit Steel", "grade": "SA516 Gr 70", "size": "10mm"},
    )
    mat_id = mat_res.json()["data"]["id"]

    so_res = await client.post(
        "/api/v1/sales-orders",
        json={
            "customer_id": cust_id,
            "title": "Audit Test Order",
            "original_delivery_date": delivery_date,
            "items": [{"item_number": 1, "description": "Test", "quantity": 1}],
        },
    )
    order_id = so_res.json()["data"]["id"]

    dwg_res = await client.post(
        "/api/v1/design/drawings",
        json={"sales_order_id": order_id, "drawing_number": f"DWG-AUD-{order_id[:8]}", "title": "Audit Test"},
    )
    dwg_id = dwg_res.json()["data"]["id"]
    rev_id = dwg_res.json()["data"]["revisions"][0]["id"]
    await client.post(
        f"/api/v1/design/revisions/{rev_id}/approval",
        json={"action": "APPROVED", "comments": "Approved"},
    )

    bom_res = await client.post(
        "/api/v1/bom",
        json={
            "sales_order_id": order_id,
            "items": [{
                "item_number": 1,
                "material_id": mat_id,
                "required_quantity": 10.0,
                "unit": "NOS",
            }],
        },
    )
    bom_id = bom_res.json()["data"]["id"]
    await client.post(f"/api/v1/bom/{bom_id}/complete")

    # 1. CREATE Store Check
    store_check_res = await client.post(f"/api/v1/inventory/store-check/{bom_id}")
    assert store_check_res.status_code == 200
    sc_data = store_check_res.json()["data"]
    store_check_id = sc_data["id"]
    item_id = sc_data["items"][0]["id"]

    # 2. EDIT / UPDATE Store Check Item remarks
    update_res = await client.put(
        f"/api/v1/inventory/store-check/{store_check_id}/items/{item_id}",
        json={"remarks": "Updated store remarks during audit inspection"},
    )
    assert update_res.status_code == 200
    assert update_res.json()["data"]["remarks"] == "Updated store remarks during audit inspection"

    # 3. DELETE / CANCEL Store Check
    delete_res = await client.delete(f"/api/v1/inventory/store-check/{store_check_id}")
    assert delete_res.status_code == 200
    assert delete_res.json()["data"]["status"] == "CANCELLED"

    # 4. Verify Audit Logs recorded
    logs_res = await client.get(f"/api/v1/audit-logs?entity_id={store_check_id}")
    assert logs_res.status_code == 200
    logs = logs_res.json()["data"]
    actions = [l["action"] for l in logs]
    assert "CREATE" in actions
    assert "DELETE" in actions