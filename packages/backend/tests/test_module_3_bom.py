"""
Tests for Module 3: BOM Preparation & Inter-Department Workflow Hand-offs
"""

from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_bom_locked_until_drawing_approved(client: AsyncClient):
    """BR-1: BOM stage is locked until Drawing Status = Approved."""
    now = datetime.now(timezone.utc)
    delivery_date = (now + timedelta(days=15)).isoformat()

    # 1. Customer
    cust_res = await client.post(
        "/api/v1/customers",
        json={"company_name": "Titan Heavy Industries", "contact_person": "Titan Contact", "city": "Pune"},
    )
    cust_id = cust_res.json()["data"]["id"]

    # 2. Material
    mat_res = await client.post(
        "/api/v1/masters/materials",
        json={"code": "MAT-TI-01", "name": "Titanium Forged Ring", "grade": "Ti-6Al-4V Gr 5", "size": "500mm OD"},
    )
    mat_id = mat_res.json()["data"]["id"]

    # 3. Sales Order
    so_res = await client.post(
        "/api/v1/sales-orders",
        json={
            "customer_id": cust_id,
            "title": "Cryogenic Tank Hydro-Formed Shell",
            "original_delivery_date": delivery_date,
            "items": [{"item_number": 1, "description": "Shell", "quantity": 1}],
        },
    )
    order_id = so_res.json()["data"]["id"]

    # 4. Attempt BOM creation BEFORE drawing approval -> Must fail with 409 Conflict
    bom_fail_res = await client.post(
        "/api/v1/bom",
        json={
            "sales_order_id": order_id,
            "items": [{"item_number": 1, "material_id": mat_id, "required_quantity": 2.0}],
        },
    )
    assert bom_fail_res.status_code == 409
    err_body = bom_fail_res.json()
    err_msg = err_body.get("detail") or err_body.get("error", {}).get("message", "")
    assert "locked until Drawing Status = Approved" in err_msg


@pytest.mark.asyncio
async def test_drawing_revision_required_flow(client: AsyncClient):
    """
    BR-2: Revision Required returns the task to Design with approver comments,
    increments revision number, and retains time in revision cycle record (Module 11).
    """
    now = datetime.now(timezone.utc)
    delivery_date = (now + timedelta(days=15)).isoformat()

    cust_res = await client.post(
        "/api/v1/customers",
        json={"company_name": "AeroSpace Tech Ltd", "contact_person": "Aero Contact", "city": "Bengaluru"},
    )
    cust_id = cust_res.json()["data"]["id"]

    so_res = await client.post(
        "/api/v1/sales-orders",
        json={
            "customer_id": cust_id,
            "title": "Aerospace Nozzle Flange",
            "original_delivery_date": delivery_date,
            "items": [{"item_number": 1, "description": "Nozzle", "quantity": 1}],
        },
    )
    order_id = so_res.json()["data"]["id"]

    # Create Drawing (Rev A)
    dwg_res = await client.post(
        "/api/v1/design/drawings",
        json={
            "sales_order_id": order_id,
            "drawing_number": f"DWG-REV-TEST-{order_id[:8]}",
            "title": "Nozzle GA Drawing",
            "current_revision": "Rev A",
        },
    )
    assert dwg_res.status_code == 201
    dwg_data = dwg_res.json()["data"]
    dwg_id = dwg_data["id"]
    rev_id = dwg_data["revisions"][0]["id"]

    # Reject / Request Revision
    rev_res = await client.post(
        f"/api/v1/design/revisions/{rev_id}/approval",
        json={"action": "REVISION_REQUIRED", "comments": "Nozzle clearance insufficient for lifting trunnion"},
    )
    assert rev_res.status_code == 200

    # Verify Drawing status changed & revision incremented to Rev B
    dwg_check = await client.get(f"/api/v1/design/drawings/{dwg_id}")
    assert dwg_check.status_code == 200
    dwg_updated = dwg_check.json()["data"]
    assert dwg_updated["status"] == "Revision Required"
    assert dwg_updated["current_revision"] == "Rev B"
    assert len(dwg_updated["revisions"]) >= 2

    # Verify Module 11 cycle time was retained
    cycles_res = await client.get(f"/api/v1/design/drawings/{dwg_id}/cycles")
    assert cycles_res.status_code == 200
    cycles = cycles_res.json()["data"]
    assert len(cycles) >= 1
    assert cycles[0]["revision_number"] == "Rev A"
    assert cycles[0]["action"] == "REVISION_REQUIRED"
    assert "Nozzle clearance" in cycles[0]["comments"]
    assert cycles[0]["duration_hours"] >= 0.1


@pytest.mark.asyncio
async def test_drawing_approved_triggers_bom_task_and_completion_sends_to_store(client: AsyncClient):
    """
    BR-3 & BR-6:
    - Drawing Approval auto-creates BOM Task (SLA: 1 day).
    - BOM Completed auto-routes order to STORE and creates Store Task.
    """
    now = datetime.now(timezone.utc)
    delivery_date = (now + timedelta(days=20)).isoformat()

    # 1. Setup Customer & Material
    cust_res = await client.post(
        "/api/v1/customers",
        json={"company_name": "Marine Heavy Craft Ltd", "contact_person": "Marine Contact", "city": "Mumbai"},
    )
    cust_id = cust_res.json()["data"]["id"]

    mat_res = await client.post(
        "/api/v1/masters/materials",
        json={"code": f"MAT-SA516-{now.timestamp()}", "name": "Steel Plate SA516 Gr 70", "grade": "SA516 Gr 70", "size": "25mm Thk"},
    )
    mat_id = mat_res.json()["data"]["id"]

    # 2. Sales Order
    so_res = await client.post(
        "/api/v1/sales-orders",
        json={
            "customer_id": cust_id,
            "title": "Subsea High Pressure Cylinder",
            "original_delivery_date": delivery_date,
            "items": [{"item_number": 1, "description": "Cylinder", "quantity": 1}],
        },
    )
    order_id = so_res.json()["data"]["id"]

    # 3. Create Drawing & Approve
    dwg_res = await client.post(
        "/api/v1/design/drawings",
        json={
            "sales_order_id": order_id,
            "drawing_number": f"DWG-AUTO-{order_id[:8]}",
            "title": "Cylinder Fabrication Blueprint",
        },
    )
    dwg_id = dwg_res.json()["data"]["id"]
    rev_id = dwg_res.json()["data"]["revisions"][0]["id"]

    appr_res = await client.post(
        f"/api/v1/design/revisions/{rev_id}/approval",
        json={"action": "APPROVED", "comments": "Dimensions verified. Cleared for BOM & fabrication."},
    )
    assert appr_res.status_code == 200

    # 4. Verify BOM Task was automatically generated with SLA
    tasks_res = await client.get(f"/api/v1/tasks?sales_order_id={order_id}&task_type=BOM")
    assert tasks_res.status_code == 200
    bom_tasks = tasks_res.json()["data"]
    assert len(bom_tasks) >= 1
    assert bom_tasks[0]["task_type"] == "BOM"
    assert bom_tasks[0]["stage"] == "BOM Preparation"

    # 5. Populate BOM with line item (master fields)
    bom_res = await client.post(
        "/api/v1/bom",
        json={
            "sales_order_id": order_id,
            "items": [
                {
                    "item_number": 1,
                    "part_number": "PRT-CYL-01",
                    "component_description": "Cylinder Main Shell Plate",
                    "material_id": mat_id,
                    "grade": "SA516 Gr 70",
                    "size": "25mm Thk",
                    "required_quantity": 4.0,
                    "unit": "NOS",
                    "remarks": "Normalized heat treated plate",
                }
            ],
        },
    )
    assert bom_res.status_code in (200, 201)
    bom_data = bom_res.json()["data"]
    bom_id = bom_data["id"]
    assert len(bom_data["items"]) == 1
    assert bom_data["items"][0]["part_number"] == "PRT-CYL-01"
    assert bom_data["items"][0]["shortage"] == 4.0  # 0 in stock -> shortage = 4.0

    # 6. Complete BOM -> Automatically sent to STORE
    complete_res = await client.post(f"/api/v1/bom/{bom_id}/complete")
    assert complete_res.status_code == 200
    assert complete_res.json()["data"]["status"] == "Completed"

    # 7. Verify Store Task was automatically created
    store_tasks_res = await client.get(f"/api/v1/tasks?sales_order_id={order_id}&task_type=STORE_CHECK")
    assert store_tasks_res.status_code == 200
    store_tasks = store_tasks_res.json()["data"]
    assert len(store_tasks) >= 1
    assert store_tasks[0]["task_type"] == "STORE_CHECK"

    # 8. Verify Sales Order status transitioned to STORE_CHECK
    so_check = await client.get(f"/api/v1/sales-orders/{order_id}")
    assert so_check.status_code == 200
    assert so_check.json()["data"]["status"] == "STORE_CHECK"


@pytest.mark.asyncio
async def test_master_dropdowns(client: AsyncClient):
    """BR-4: Material, Grade, Size and Unit are chosen from master dropdowns."""
    # Grades dropdown
    grades_res = await client.get("/api/v1/masters/dropdowns/grades")
    assert grades_res.status_code == 200
    grades = grades_res.json()["data"]
    assert "SA516 Gr 70" in grades
    assert "SS304" in grades

    # Sizes dropdown
    sizes_res = await client.get("/api/v1/masters/dropdowns/sizes")
    assert sizes_res.status_code == 200
    sizes = sizes_res.json()["data"]
    assert "25mm Thk" in sizes

    # Materials dropdown
    mats_res = await client.get("/api/v1/masters/dropdowns/materials")
    assert mats_res.status_code == 200
    assert isinstance(mats_res.json()["data"], list)

    # Units dropdown
    units_res = await client.get("/api/v1/masters/units")
    assert units_res.status_code == 200
    assert isinstance(units_res.json()["data"], list)
