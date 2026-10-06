"""
Customer and Master Data API Tests
"""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_create_and_list_customers(client: AsyncClient):
    # 1. Create Customer
    payload = {
        "company_name": "Atlas Heavy Engineering",
        "contact_person": "Sunil Patil",
        "email": "sunil@atlaseng.com",
        "phone": "+91 22 2456 7890",
        "city": "Mumbai",
        "state": "Maharashtra",
        "gst_number": "27AAACA1234A1Z5",
    }
    create_res = await client.post("/api/v1/customers", json=payload)
    assert create_res.status_code == 201
    cust = create_res.json()["data"]
    assert cust["company_name"] == "Atlas Heavy Engineering"
    cust_id = cust["id"]

    # 2. List Customers
    list_res = await client.get("/api/v1/customers")
    assert list_res.status_code == 200
    assert list_res.json()["total"] >= 1

    # 3. Get Customer by ID
    get_res = await client.get(f"/api/v1/customers/{cust_id}")
    assert get_res.status_code == 200
    assert get_res.json()["data"]["id"] == cust_id


@pytest.mark.asyncio
async def test_masters_crud(client: AsyncClient):
    # Category
    cat_res = await client.post(
        "/api/v1/masters/categories",
        json={"name": "Steel Plates", "display_name": "Steel Plates", "description": "Plates"},
    )
    assert cat_res.status_code == 201
    cat_id = cat_res.json()["data"]["id"]

    # Unit
    unit_res = await client.post(
        "/api/v1/masters/units",
        json={"name": "Kilogram", "symbol": "KG"},
    )
    assert unit_res.status_code == 201
    unit_id = unit_res.json()["data"]["id"]

    # Material
    mat_res = await client.post(
        "/api/v1/masters/materials",
        json={
            "code": "MAT-PLT-10",
            "name": "Mild Steel Plate 10mm",
            "category_id": cat_id,
            "unit_id": unit_id,
            "minimum_stock": 50.0,
            "reorder_level": 20.0,
        },
    )
    assert mat_res.status_code == 201
    assert mat_res.json()["data"]["code"] == "MAT-PLT-10"

    # Warehouse
    wh_res = await client.post(
        "/api/v1/masters/warehouses",
        json={"name": "Central Yard", "code": "WH-CY"},
    )
    assert wh_res.status_code == 201
    assert wh_res.json()["data"]["code"] == "WH-CY"
