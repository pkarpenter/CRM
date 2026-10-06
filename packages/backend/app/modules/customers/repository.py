"""
Customers Module — Repository
"""

from typing import Optional
from sqlalchemy import func, select, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.customers.models import Customer


class CustomerRepository:
    """Data access layer for customers."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, customer_id: str) -> Optional[Customer]:
        result = await self.db.execute(
            select(Customer).where(Customer.id == customer_id, Customer.is_deleted.is_(False))
        )
        return result.scalar_one_or_none()

    async def list_customers(
        self,
        offset: int = 0,
        limit: int = 20,
        search: Optional[str] = None,
        city: Optional[str] = None,
        state: Optional[str] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Customer], int]:
        query = select(Customer).where(Customer.is_deleted.is_(False))

        if search:
            pattern = f"%{search.lower()}%"
            query = query.where(
                or_(
                    func.lower(Customer.company_name).like(pattern),
                    func.lower(Customer.contact_person).like(pattern),
                    func.lower(Customer.email).like(pattern),
                    func.lower(Customer.phone).like(pattern),
                    func.lower(Customer.gst_number).like(pattern),
                )
            )

        if city:
            query = query.where(func.lower(Customer.city) == city.lower())
        if state:
            query = query.where(func.lower(Customer.state) == state.lower())
        if is_active is not None:
            query = query.where(Customer.is_active == is_active)

        # Count total
        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        # Paginate
        query = query.order_by(Customer.company_name.asc()).offset(offset).limit(limit)
        result = await self.db.execute(query)
        items = list(result.scalars().all())

        return items, total

    async def create(self, customer: Customer) -> Customer:
        self.db.add(customer)
        await self.db.flush()
        return customer

    async def soft_delete(self, customer: Customer, deleted_by: str) -> None:
        customer.soft_delete(deleted_by)
        await self.db.flush()
