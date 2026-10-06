"""
Global Search Module — API Router
"""

from typing import Any
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.schemas.base import ApiResponse
from app.core.database import get_db
from app.modules.auth.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.customers.models import Customer
from app.modules.design.models import Drawing
from app.modules.masters.models import Material
from app.modules.purchase.models import PurchaseOrder
from app.modules.sales_orders.models import SalesOrder

router = APIRouter(prefix="/search", tags=["Global Search"])


@router.get("", response_model=ApiResponse[dict[str, list[dict[str, Any]]]])
async def global_search(
    q: str = Query(..., min_length=2, max_length=100),
    limit: int = Query(default=5, ge=1, le=20),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    pattern = f"%{q.lower()}%"
    results: dict[str, list[dict[str, Any]]] = {
        "sales_orders": [],
        "customers": [],
        "materials": [],
        "drawings": [],
        "purchase_orders": [],
    }

    # Sales Orders
    so_q = await db.execute(
        select(SalesOrder)
        .where(
            SalesOrder.is_deleted.is_(False),
            func.lower(SalesOrder.order_number).like(pattern) | func.lower(SalesOrder.title).like(pattern),
        )
        .limit(limit)
    )
    for so in so_q.scalars().all():
        results["sales_orders"].append(
            {
                "id": so.id,
                "order_number": so.order_number,
                "title": so.title,
                "status": so.status,
            }
        )

    # Customers
    cust_q = await db.execute(
        select(Customer)
        .where(
            Customer.is_deleted.is_(False),
            func.lower(Customer.company_name).like(pattern)
            | func.lower(Customer.contact_person).like(pattern)
            | func.lower(Customer.email).like(pattern),
        )
        .limit(limit)
    )
    for c in cust_q.scalars().all():
        results["customers"].append(
            {
                "id": c.id,
                "company_name": c.company_name,
                "contact_person": c.contact_person,
                "city": c.city,
            }
        )

    # Materials
    mat_q = await db.execute(
        select(Material)
        .where(
            Material.is_deleted.is_(False),
            func.lower(Material.name).like(pattern) | func.lower(Material.code).like(pattern),
        )
        .limit(limit)
    )
    for m in mat_q.scalars().all():
        results["materials"].append(
            {
                "id": m.id,
                "code": m.code,
                "name": m.name,
            }
        )

    # Drawings
    dwg_q = await db.execute(
        select(Drawing)
        .where(
            func.lower(Drawing.drawing_number).like(pattern) | func.lower(Drawing.title).like(pattern)
        )
        .limit(limit)
    )
    for d in dwg_q.scalars().all():
        results["drawings"].append(
            {
                "id": d.id,
                "drawing_number": d.drawing_number,
                "title": d.title,
                "revision": d.current_revision,
                "status": d.status,
            }
        )

    # Purchase Orders
    po_q = await db.execute(
        select(PurchaseOrder)
        .where(
            PurchaseOrder.is_deleted.is_(False),
            func.lower(PurchaseOrder.po_number).like(pattern),
        )
        .limit(limit)
    )
    for p in po_q.scalars().all():
        results["purchase_orders"].append(
            {
                "id": p.id,
                "po_number": p.po_number,
                "status": p.status,
                "total_amount": p.total_amount,
            }
        )

    return ApiResponse(data=results)
