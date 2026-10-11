"""
End-to-End Sales Order Lifecycle Tests
"""

from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_full_sales_order_lifecycle(client: AsyncClient):
    now = datetime.now(timezone.utc)
    delivery_date = (now + timedelta(days=15)).isoformat()

    # 1. Create Customer
    cust_res = await client.post(
        "/api/v1/customers",
        json={
            "company_name": "Apex Engineering Ltd",
            "contact_person": "Rohan Gupta",
            "email": "rohan@apex.com",
            "city": "Bengaluru",
        },
    )
    assert cust_res.status_code == 201
    cust_id = cust_res.json()["data"]["id"]

    # 2. Create Master Material
    mat_res = await client.post(
        "/api/v1/masters/materials",
        json={
            "code": "MAT-PIPE-50",
            "name": "Seamless Pipe 50mm",
            "minimum_stock": 10.0,
        },
    )
    assert mat_res.status_code == 201
    mat_id = mat_res.json()["data"]["id"]

    # 3. Create Sales Order
    so_res = await client.post(
        "/api/v1/sales-orders",
        json={
            "customer_id": cust_id,
            "title": "Pressure Vessel Fabrication",
            "priority": "HIGH",
            "original_delivery_date": delivery_date,
            "quantity": 2,
            "items": [
                {
                    "item_number": 1,
                    "description": "50mm Vessel Shell",
                    "quantity": 2,
                    "unit_price": 50000.0,
                }
            ],
        },
    )
    assert so_res.status_code == 201
    so_data = so_res.json()["data"]
    order_id = so_data["id"]
    assert so_data["status"] == "DRAFT"
    assert so_data["order_number"].startswith("SO-")

    # 4. Transition Sales Order: DRAFT -> CONFIRMED
    trans_res = await client.post(
        f"/api/v1/sales-orders/{order_id}/transition",
        json={"to_state": "CONFIRMED", "remarks": "Advance received"},
    )
    assert trans_res.status_code == 200
    assert trans_res.json()["data"]["status"] == "CONFIRMED"

    # 5. Verify Design Task was auto-generated
    tasks_res = await client.get(f"/api/v1/tasks?sales_order_id={order_id}")
    assert tasks_res.status_code == 200
    assert tasks_res.json()["total"] >= 1
    task_id = tasks_res.json()["data"][0]["id"]

    # 6. Task lifecycle: Start task -> Complete task
    start_t_res = await client.post(f"/api/v1/tasks/{task_id}/start")
    assert start_t_res.status_code == 200
    assert start_t_res.json()["data"]["status"] == "IN_PROGRESS"

    comp_t_res = await client.post(
        f"/api/v1/tasks/{task_id}/complete",
        json={"result": "DONE", "remarks": "Design ready"},
    )
    assert comp_t_res.status_code == 200
    assert comp_t_res.json()["data"]["status"] == "COMPLETED"

    # 7. Design: Create drawing & approve
    dwg_res = await client.post(
        "/api/v1/design/drawings",
        json={
            "sales_order_id": order_id,
            "drawing_number": f"DWG-{so_data['order_number']}",
            "title": "General Arrangement Drawing",
        },
    )
    assert dwg_res.status_code == 201
    dwg_id = dwg_res.json()["data"]["id"]
    rev_id = dwg_res.json()["data"]["revisions"][0]["id"]

    appr_res = await client.post(
        f"/api/v1/design/revisions/{rev_id}/approval",
        json={"action": "APPROVED", "comments": "Approved for manufacture"},
    )
    assert appr_res.status_code == 200

    # Regression: approval must progress a CONFIRMED order to DESIGN_APPROVED
    # (a refactor once reset the loaded sales order to None, silently
    # skipping this transition).
    so_after_approval = await client.get(f"/api/v1/sales-orders/{order_id}")
    assert so_after_approval.status_code == 200
    assert so_after_approval.json()["data"]["status"] == "DESIGN_APPROVED"

    # 8. BOM: Create Bill of Materials
    bom_res = await client.post(
        "/api/v1/bom",
        json={
            "sales_order_id": order_id,
            "items": [
                {
                    "item_number": 1,
                    "material_id": mat_id,
                    "required_quantity": 5.0,
                    "unit": "NOS",
                }
            ],
        },
    )
    assert bom_res.status_code == 201
    bom_id = bom_res.json()["data"]["id"]

    # 9. Store Check on BOM
    check_res = await client.post(f"/api/v1/bom/{bom_id}/store-check")
    assert check_res.status_code == 200
    check_data = check_res.json()["data"]
    assert check_data["has_shortage"] is True  # 0 on hand, 5 required
    assert check_data["shortage_items_count"] == 1

    # 10. Inventory: Receive material into warehouse
    inward_res = await client.post(
        "/api/v1/inventory/receipts",
        json={
            "material_id": mat_id,
            "quantity": 10.0,
            "unit": "NOS",
            "batch_number": "BATCH-001",
        },
    )
    assert inward_res.status_code == 201

    # 11. Run Store Check again — now stock is available!
    check_res2 = await client.post(f"/api/v1/bom/{bom_id}/store-check")
    assert check_res2.status_code == 200
    assert check_res2.json()["data"]["has_shortage"] is False

    # 12. Production: Start Job
    job_res = await client.post(
        "/api/v1/production/jobs",
        json={"sales_order_id": order_id, "quantity": 2},
    )
    assert job_res.status_code == 201
    job_id = job_res.json()["data"]["id"]

    # 13. QC: Log Inspection
    qc_res = await client.post(
        "/api/v1/quality-control/inspections",
        json={
            "production_job_id": job_id,
            "sales_order_id": order_id,
            "result": "APPROVED",
            "overall_remarks": "Passed all dimensional checks",
            "items": [],
        },
    )
    assert qc_res.status_code == 201
    assert qc_res.json()["data"]["result"] == "APPROVED"

    # 14. Dispatch: Create -> Pack -> Ship -> Deliver
    disp_res = await client.post("/api/v1/dispatch", json={"sales_order_id": order_id})
    assert disp_res.status_code == 201
    disp_id = disp_res.json()["data"]["id"]

    pack_res = await client.post(f"/api/v1/dispatch/{disp_id}/pack", json={"total_packages": 2})
    assert pack_res.status_code == 200

    ship_res = await client.post(
        f"/api/v1/dispatch/{disp_id}/ship",
        json={"transporter_name": "FastTrack Logistics", "vehicle_number": "MH-12-AB-1234"},
    )
    assert ship_res.status_code == 200

    deliv_res = await client.post(
        f"/api/v1/dispatch/{disp_id}/deliver",
        json={"received_by": "Rohan Gupta, Apex Ltd"},
    )
    assert deliv_res.status_code == 200
    assert deliv_res.json()["data"]["status"] == "DELIVERED"

    # 15. Verify Sales Order transitioned to COMPLETED
    final_so_res = await client.get(f"/api/v1/sales-orders/{order_id}")
    assert final_so_res.status_code == 200
    assert final_so_res.json()["data"]["status"] == "COMPLETED"

    # 16. Control Tower KPI check
    ct_res = await client.get("/api/v1/dashboard/control-tower")
    assert ct_res.status_code == 200
    assert "total_active_orders" in ct_res.json()["data"]
