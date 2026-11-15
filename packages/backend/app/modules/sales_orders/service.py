"""
Sales Orders Module — Service Layer
"""

from datetime import datetime, timezone
from typing import Any, Optional
from uuid import uuid4
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.constants import OrderStatus, TaskType
from app.core.exceptions import NotFoundError, ValidationError
from app.modules.audit_logs.models import AuditLog
from app.modules.customers.models import Customer
from app.modules.customers.repository import CustomerRepository
from app.modules.sales_orders.models import SalesOrder, SalesOrderItem
from app.modules.sales_orders.repository import SalesOrderRepository
from app.modules.sales_orders.schemas import (
    SalesOrderCreate,
    SalesOrderItemCreate,
    SalesOrderTransitionRequest,
    SalesOrderUpdate,
)
from app.modules.tasks.models import Task
from app.modules.tasks.repository import TaskRepository
from app.workflow.engine import WorkflowEngine
import time

_SO_LIST_CACHE: dict[str, tuple[list[SalesOrder], int, float]] = {}
_SO_CACHE_TTL = 30.0


def invalidate_so_cache():
    _SO_LIST_CACHE.clear()


class SalesOrderService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = SalesOrderRepository(db)
        self.customer_repo = CustomerRepository(db)
        self.task_repo = TaskRepository(db)
        self.workflow_engine = WorkflowEngine(db)

    async def get_order(self, order_id: str, load_items: bool = True) -> SalesOrder:
        order = await self.repo.get_by_id(order_id, load_items=load_items)
        if not order:
            raise NotFoundError("Sales order not found")
        return order

    async def list_orders(
        self,
        page: int = 1,
        page_size: int = 20,
        customer_id: Optional[str] = None,
        status: Optional[str] = None,
        priority: Optional[str] = None,
        search: Optional[str] = None,
        date_from: Optional[datetime] = None,
        date_to: Optional[datetime] = None,
    ) -> tuple[list[SalesOrder], int]:
        cache_key = f"{page}:{page_size}:{customer_id}:{status}:{priority}:{search}:{date_from}:{date_to}"
        now_ts = time.time()
        if cache_key in _SO_LIST_CACHE:
            items, total, ts = _SO_LIST_CACHE[cache_key]
            if now_ts - ts < _SO_CACHE_TTL:
                return items, total

        offset = (page - 1) * page_size
        items, total = await self.repo.list_orders(
            offset=offset,
            limit=page_size,
            customer_id=customer_id,
            status=status,
            priority=priority,
            search=search,
            date_from=date_from,
            date_to=date_to,
        )
        _SO_LIST_CACHE[cache_key] = (items, total, now_ts)
        return items, total

    async def get_next_order_number(self) -> dict:
        now = datetime.now(timezone.utc)
        year = now.year
        seq = await self.repo.get_next_sequence(year)
        order_number = f"SO-{year}-{seq:04d}"
        return {
            "order_number": order_number,
            "order_date": now.strftime("%Y-%m-%d"),
            "sequence": seq,
            "year": year,
        }

    async def create_order(self, data: SalesOrderCreate, created_by: str) -> SalesOrder:
        customer = None
        if data.customer_id:
            customer = await self.customer_repo.get_by_id(data.customer_id)

        if not customer:
            cust_name = (data.customer_name or "").strip()
            if cust_name:
                existing_customers, _ = await self.customer_repo.list_customers(search=cust_name, limit=5)
                customer = next((c for c in existing_customers if c.company_name.lower() == cust_name.lower()), None)
                if not customer:
                    customer = Customer(
                        id=str(uuid4()),
                        company_name=cust_name,
                        contact_person=cust_name,
                        phone=data.customer_contact.strip() if data.customer_contact else None,
                        mobile=data.customer_contact.strip() if data.customer_contact else None,
                        country="India",
                        is_active=True,
                        created_by=created_by,
                    )
                    customer = await self.customer_repo.create(customer)
            else:
                all_customers, _ = await self.customer_repo.list_customers(limit=1)
                if all_customers:
                    customer = all_customers[0]
                else:
                    customer = Customer(
                        id=str(uuid4()),
                        company_name="General Customer",
                        contact_person="General Contact",
                        country="India",
                        is_active=True,
                        created_by=created_by,
                    )
                    customer = await self.customer_repo.create(customer)

        now = datetime.now(timezone.utc)
        year = now.year
        seq = await self.repo.get_next_sequence(year)
        order_number = (data.order_number or "").strip()
        if not order_number:
            order_number = f"SO-{year}-{seq:04d}"
        else:
            try:
                parts = order_number.split("-")
                if len(parts) >= 3 and parts[-1].isdigit():
                    parsed_seq = int(parts[-1])
                    if parsed_seq >= seq:
                        seq = parsed_seq
            except Exception:
                pass

        order_status = data.status or OrderStatus.DRAFT

        order = SalesOrder(
            id=str(uuid4()),
            order_number=order_number,
            sequence_number=seq,
            customer_id=customer.id,
            title=data.title,
            description=data.description,
            specifications=data.specifications,
            priority=data.priority,
            original_delivery_date=data.original_delivery_date or now,
            order_date=data.order_date or now,
            quantity=data.quantity,
            total_amount=data.total_amount,
            currency=data.currency,
            customer_po_number=data.customer_po_number,
            sales_person=data.sales_person,
            remarks=data.remarks,
            status=order_status,
            confirmed_at=now if order_status == OrderStatus.CONFIRMED else None,
            created_by=created_by,
        )
        await self.repo.create(order)

        # Add line items
        for idx, it in enumerate(data.items, start=1):
            line_item = SalesOrderItem(
                id=str(uuid4()),
                sales_order_id=order.id,
                item_number=it.item_number or idx,
                description=it.description,
                quantity=it.quantity,
                unit=it.unit,
                unit_price=it.unit_price,
                total_price=it.total_price,
                specifications=it.specifications,
                remarks=it.remarks,
            )
            await self.repo.add_item(line_item)

        # Automatically spawn Design Task if order starts as CONFIRMED
        if order_status == OrderStatus.CONFIRMED:
            design_task = Task(
                id=str(uuid4()),
                sales_order_id=order.id,
                task_type=TaskType.DESIGN,
                stage="DESIGN",
                priority=order.priority,
                title=f"Design Drafting for {order.order_number}",
                allowed_days=3,
                created_by=created_by,
            )
            await self.task_repo.create(design_task)

        # Audit Log: Creation
        audit = AuditLog(
            id=str(uuid4()),
            user_id=created_by,
            entity_type="SALES_ORDER",
            entity_id=order.id,
            action="CREATE",
            timestamp=now,
            details=f"Created Sales Order {order.order_number} for Customer '{customer.company_name}'",
        )
        self.db.add(audit)

        await self.db.commit()
        invalidate_so_cache()
        return await self.get_order(order.id)

    async def update_order(self, order_id: str, data: SalesOrderUpdate, updated_by: str) -> SalesOrder:
        order = await self.get_order(order_id)
        now = datetime.now(timezone.utc)

        dumped = data.model_dump(exclude_unset=True)
        if "order_number" in dumped or "order_date" in dumped:
            field_name = "Sales Order Number" if "order_number" in dumped else "Sales Order Date"
            raise ValidationError(
                f"{field_name} is a permanent, immutable audit record and cannot be changed through the system under any circumstances. "
                "This record is locked to guarantee regulatory and workflow integrity. "
                "If an adjustment is strictly required, please contact your Database Administrator directly.",
                details={"field": "order_number" if "order_number" in dumped else "order_date"},
            )

        # Update customer info if provided
        if (data.customer_name or data.customer_contact) and order.customer:
            if data.customer_name:
                order.customer.company_name = data.customer_name.strip()
                order.customer.contact_person = data.customer_name.strip()
            if data.customer_contact:
                order.customer.phone = data.customer_contact.strip()
                order.customer.mobile = data.customer_contact.strip()

        changed_fields = []
        for k, v in dumped.items():
            if k in ("order_number", "order_date"):
                continue
            if k not in ("customer_name", "customer_contact") and hasattr(order, k):
                old_val = getattr(order, k)
                if old_val != v:
                    changed_fields.append(k)
                setattr(order, k, v)

        order.updated_by = updated_by

        # Audit Log: Update
        audit = AuditLog(
            id=str(uuid4()),
            user_id=updated_by,
            entity_type="SALES_ORDER",
            entity_id=order.id,
            action="UPDATE",
            timestamp=now,
            details=f"Updated Sales Order {order.order_number} fields: {', '.join(changed_fields) if changed_fields else 'general details'}",
        )
        self.db.add(audit)

        await self.db.commit()
        invalidate_so_cache()
        return await self.get_order(order.id)

    async def delete_order(self, order_id: str, deleted_by: str) -> bool:
        order = await self.get_order(order_id)
        now = datetime.now(timezone.utc)
        order.soft_delete(deleted_by)

        # Audit Log: Delete
        audit = AuditLog(
            id=str(uuid4()),
            user_id=deleted_by,
            entity_type="SALES_ORDER",
            entity_id=order.id,
            action="DELETE",
            timestamp=now,
            details=f"Deleted Sales Order {order.order_number}",
        )
        self.db.add(audit)

        await self.db.commit()
        invalidate_so_cache()
        return True

    async def transition_order(
        self,
        order_id: str,
        data: SalesOrderTransitionRequest,
        user: Any,
    ) -> SalesOrder:
        order = await self.get_order(order_id)
        old_status = order.status
        
        # Execute workflow transition
        event = await self.workflow_engine.transition(
            entity_type="sales_order",
            entity_id=order.id,
            from_status=order.status,
            to_status=data.to_state,
            user=user,
            remarks=data.remarks,
            extra_data=data.metadata,
        )

        order.status = data.to_state
        order.updated_by = user.id

        # Lifecycle automation triggers
        now = datetime.now(timezone.utc)
        if data.to_state == OrderStatus.CONFIRMED:
            order.confirmed_at = now
            # Automatically spawn Design Task
            design_task = Task(
                id=str(uuid4()),
                sales_order_id=order.id,
                task_type=TaskType.DESIGN,
                stage="DESIGN",
                priority=order.priority,
                title=f"Design Drafting for {order.order_number}",
                allowed_days=3,
                created_by=user.id,
            )
            await self.task_repo.create(design_task)
        elif data.to_state == OrderStatus.COMPLETED:
            order.completed_at = now

        # Audit Log: Status Change
        audit = AuditLog(
            id=str(uuid4()),
            user_id=user.id,
            entity_type="SALES_ORDER",
            entity_id=order.id,
            action="STATUS_CHANGE",
            field_name="status",
            old_value=old_status,
            new_value=data.to_state,
            timestamp=now,
            details=f"Order status changed from {old_status} to {data.to_state}. Remarks: {data.remarks or 'N/A'}",
        )
        self.db.add(audit)

        await self.db.commit()
        invalidate_so_cache()
        return await self.get_order(order.id)
