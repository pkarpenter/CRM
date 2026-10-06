"""
BOM Module — Service Layer
"""

from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.modules.bom.models import BOMHeader, BOMItem
from app.modules.bom.repository import BOMRepository
from app.modules.bom.schemas import (
    BOMHeaderCreate,
    BOMHeaderUpdate,
    BOMItemCreate,
    BOMStoreCheckItem,
    BOMStoreCheckResult,
)
from app.modules.inventory.models import MaterialReservation, StockLedger
from app.modules.masters.models import Material
from app.modules.sales_orders.models import SalesOrder


class BOMService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = BOMRepository(db)

    async def get_bom(self, bom_id: str) -> BOMHeader:
        bom = await self.repo.get_by_id(bom_id)
        if not bom:
            raise NotFoundError("BOM not found")
        return bom

    async def get_bom_by_order(self, sales_order_id: str) -> Optional[BOMHeader]:
        return await self.repo.get_by_sales_order_id(sales_order_id)

    async def list_boms(self, page: int = 1, page_size: int = 20) -> tuple[list[BOMHeader], int]:
        offset = (page - 1) * page_size
        return await self.repo.list_boms(offset, page_size)

    async def create_bom(self, data: BOMHeaderCreate, user_id: str) -> BOMHeader:
        existing = await self.repo.get_by_sales_order_id(data.sales_order_id)
        if existing:
            raise ConflictError("A BOM already exists for this sales order")

        # Fetch sales order to verify
        so_result = await self.db.execute(
            select(SalesOrder).where(SalesOrder.id == data.sales_order_id)
        )
        sales_order = so_result.scalar_one_or_none()
        if not sales_order:
            raise NotFoundError("Sales order not found")

        bom_number = f"BOM-{sales_order.order_number}"
        header = BOMHeader(
            id=str(uuid4()),
            sales_order_id=data.sales_order_id,
            bom_number=bom_number,
            status="DRAFT",
            version=1,
            remarks=data.remarks,
            is_validated=False,
            created_by=user_id,
        )
        await self.repo.create_header(header)

        for idx, it in enumerate(data.items, start=1):
            bom_item = BOMItem(
                id=str(uuid4()),
                bom_header_id=header.id,
                item_number=it.item_number or idx,
                material_id=it.material_id,
                description=it.description,
                grade=it.grade,
                size=it.size,
                required_quantity=it.required_quantity,
                unit=it.unit,
                remarks=it.remarks,
            )
            await self.repo.add_item(bom_item)

        await self.db.commit()
        return await self.get_bom(header.id)

    async def update_bom(self, bom_id: str, data: BOMHeaderUpdate, user_id: str) -> BOMHeader:
        bom = await self.get_bom(bom_id)
        if data.remarks is not None:
            bom.remarks = data.remarks
        bom.updated_by = user_id
        await self.db.commit()
        return bom

    async def run_store_check(self, bom_id: str) -> BOMStoreCheckResult:
        """
        Compute stock availability for every BOM item:
        on_hand = sum(INWARD) - sum(ISSUE)
        reserved = sum(ACTIVE MaterialReservation)
        free_stock = max(0, on_hand - reserved)
        shortage = max(0, required - free_stock)
        """
        bom = await self.get_bom(bom_id)
        items_result: list[BOMStoreCheckItem] = []
        has_shortage = False

        for it in bom.items:
            # 1. Total Inward
            inward_res = await self.db.execute(
                select(func.coalesce(func.sum(StockLedger.quantity), 0.0)).where(
                    StockLedger.material_id == it.material_id,
                    StockLedger.transaction_type == "INWARD",
                )
            )
            inward_qty = float(inward_res.scalar_one())

            # 2. Total Issue
            issue_res = await self.db.execute(
                select(func.coalesce(func.sum(StockLedger.quantity), 0.0)).where(
                    StockLedger.material_id == it.material_id,
                    StockLedger.transaction_type == "ISSUE",
                )
            )
            issue_qty = float(issue_res.scalar_one())

            on_hand = max(0.0, inward_qty - issue_qty)

            # 3. Active Reservations
            res_query = await self.db.execute(
                select(func.coalesce(func.sum(MaterialReservation.reserved_quantity - MaterialReservation.issued_quantity), 0.0)).where(
                    MaterialReservation.material_id == it.material_id,
                    MaterialReservation.status == "ACTIVE",
                )
            )
            reserved_qty = float(res_query.scalar_one())

            free_stock = max(0.0, on_hand - reserved_qty)
            shortage = max(0.0, it.required_quantity - free_stock)

            if shortage > 0:
                has_shortage = True
                status = "SHORTAGE" if free_stock == 0 else "PARTIAL"
            else:
                status = "AVAILABLE"

            # Update item cached values in DB
            it.available_stock = free_stock
            it.reserved_stock = reserved_qty
            it.shortage = shortage
            it.availability_status = status

            mat_code = it.material.code if it.material else "N/A"
            mat_name = it.material.name if it.material else "Unknown"

            items_result.append(
                BOMStoreCheckItem(
                    material_id=it.material_id,
                    material_code=mat_code,
                    material_name=mat_name,
                    required_quantity=it.required_quantity,
                    current_stock=on_hand,
                    reserved_stock=reserved_qty,
                    free_stock=free_stock,
                    shortage=shortage,
                    status=status,
                )
            )

        bom.is_validated = True
        bom.status = "SHORTAGE" if has_shortage else "READY"
        await self.db.commit()

        shortage_count = sum(1 for item in items_result if item.shortage > 0)
        return BOMStoreCheckResult(
            bom_id=bom.id,
            has_shortage=has_shortage,
            total_items=len(items_result),
            shortage_items_count=shortage_count,
            items=items_result,
        )
