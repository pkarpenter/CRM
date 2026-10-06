"""
Customers Module — Service
"""

from typing import Optional
from uuid import uuid4
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.modules.customers.models import Customer
from app.modules.customers.repository import CustomerRepository
from app.modules.customers.schemas import CustomerCreate, CustomerUpdate


class CustomerService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = CustomerRepository(db)

    async def get_customer(self, customer_id: str) -> Customer:
        customer = await self.repo.get_by_id(customer_id)
        if not customer:
            raise NotFoundError(message="Customer not found")
        return customer

    async def list_customers(
        self,
        page: int = 1,
        page_size: int = 20,
        search: Optional[str] = None,
        city: Optional[str] = None,
        state: Optional[str] = None,
        is_active: Optional[bool] = None,
    ) -> tuple[list[Customer], int]:
        offset = (page - 1) * page_size
        return await self.repo.list_customers(
            offset=offset,
            limit=page_size,
            search=search,
            city=city,
            state=state,
            is_active=is_active,
        )

    async def create_customer(self, data: CustomerCreate, created_by: str) -> Customer:
        customer = Customer(
            id=str(uuid4()),
            created_by=created_by,
            **data.model_dump(),
        )
        await self.repo.create(customer)
        await self.db.commit()
        return customer

    async def update_customer(self, customer_id: str, data: CustomerUpdate, updated_by: str) -> Customer:
        customer = await self.get_customer(customer_id)
        update_dict = data.model_dump(exclude_unset=True)
        for key, val in update_dict.items():
            setattr(customer, key, val)
        customer.updated_by = updated_by
        await self.db.commit()
        return customer

    async def delete_customer(self, customer_id: str, deleted_by: str) -> None:
        customer = await self.get_customer(customer_id)
        await self.repo.soft_delete(customer, deleted_by)
        await self.db.commit()
