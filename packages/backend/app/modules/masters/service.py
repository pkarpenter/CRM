"""
Masters Module — Service Layer
"""

from typing import Optional
from uuid import uuid4
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictError, NotFoundError
from app.modules.masters.models import (
    MaterialCategory,
    Unit,
    Material,
    Supplier,
    Warehouse,
    StorageLocation,
    ProductionStageMaster,
)
from app.modules.masters.repository import MasterRepository
from app.modules.masters.schemas import (
    MaterialCategoryCreate,
    MaterialCategoryUpdate,
    UnitCreate,
    UnitUpdate,
    MaterialCreate,
    MaterialUpdate,
    SupplierCreate,
    SupplierUpdate,
    WarehouseCreate,
    WarehouseUpdate,
    StorageLocationCreate,
    StorageLocationUpdate,
    ProductionStageMasterCreate,
    ProductionStageMasterUpdate,
)


class MasterService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = MasterRepository(db)

    # Categories
    async def list_categories(self, active_only: bool = False):
        return await self.repo.list_categories(active_only)

    async def create_category(self, data: MaterialCategoryCreate):
        cat = MaterialCategory(id=str(uuid4()), **data.model_dump())
        await self.repo.create_category(cat)
        await self.db.commit()
        return cat

    async def update_category(self, cat_id: str, data: MaterialCategoryUpdate):
        cat = await self.repo.get_category(cat_id)
        if not cat:
            raise NotFoundError("Category not found")
        for k, v in data.model_dump(exclude_unset=True).items():
            setattr(cat, k, v)
        await self.db.commit()
        return cat

    # Units
    async def list_units(self, active_only: bool = False):
        return await self.repo.list_units(active_only)

    async def create_unit(self, data: UnitCreate):
        unit = Unit(id=str(uuid4()), **data.model_dump())
        await self.repo.create_unit(unit)
        await self.db.commit()
        return unit

    async def update_unit(self, unit_id: str, data: UnitUpdate):
        unit = await self.repo.get_unit(unit_id)
        if not unit:
            raise NotFoundError("Unit not found")
        for k, v in data.model_dump(exclude_unset=True).items():
            setattr(unit, k, v)
        await self.db.commit()
        return unit

    # Materials
    async def list_materials(
        self,
        page: int = 1,
        page_size: int = 20,
        search: Optional[str] = None,
        category_id: Optional[str] = None,
        active_only: bool = False,
    ):
        offset = (page - 1) * page_size
        return await self.repo.list_materials(
            offset=offset,
            limit=page_size,
            search=search,
            category_id=category_id,
            active_only=active_only,
        )

    async def get_material(self, mat_id: str):
        mat = await self.repo.get_material(mat_id)
        if not mat:
            raise NotFoundError("Material not found")
        return mat

    async def create_material(self, data: MaterialCreate, created_by: str):
        existing = await self.repo.get_material_by_code(data.code)
        if existing:
            raise ConflictError(f"Material with code '{data.code}' already exists")
        mat = Material(id=str(uuid4()), created_by=created_by, **data.model_dump())
        await self.repo.create_material(mat)
        await self.db.commit()
        return await self.repo.get_material(mat.id)

    async def update_material(self, mat_id: str, data: MaterialUpdate, updated_by: str):
        mat = await self.get_material(mat_id)
        for k, v in data.model_dump(exclude_unset=True).items():
            setattr(mat, k, v)
        mat.updated_by = updated_by
        await self.db.commit()
        return await self.repo.get_material(mat.id)

    async def delete_material(self, mat_id: str, deleted_by: str):
        mat = await self.get_material(mat_id)
        mat.soft_delete(deleted_by)
        await self.db.commit()

    # Suppliers
    async def list_suppliers(
        self,
        page: int = 1,
        page_size: int = 20,
        search: Optional[str] = None,
        active_only: bool = False,
    ):
        offset = (page - 1) * page_size
        return await self.repo.list_suppliers(
            offset=offset,
            limit=page_size,
            search=search,
            active_only=active_only,
        )

    async def get_supplier(self, sup_id: str):
        sup = await self.repo.get_supplier(sup_id)
        if not sup:
            raise NotFoundError("Supplier not found")
        return sup

    async def create_supplier(self, data: SupplierCreate, created_by: str):
        sup = Supplier(id=str(uuid4()), created_by=created_by, **data.model_dump())
        await self.repo.create_supplier(sup)
        await self.db.commit()
        return sup

    async def update_supplier(self, sup_id: str, data: SupplierUpdate, updated_by: str):
        sup = await self.get_supplier(sup_id)
        for k, v in data.model_dump(exclude_unset=True).items():
            setattr(sup, k, v)
        sup.updated_by = updated_by
        await self.db.commit()
        return sup

    # Warehouses
    async def list_warehouses(self, active_only: bool = False):
        return await self.repo.list_warehouses(active_only)

    async def create_warehouse(self, data: WarehouseCreate):
        wh = Warehouse(id=str(uuid4()), **data.model_dump())
        await self.repo.create_warehouse(wh)
        await self.db.commit()
        return wh

    async def update_warehouse(self, wh_id: str, data: WarehouseUpdate):
        wh = await self.repo.get_warehouse(wh_id)
        if not wh:
            raise NotFoundError("Warehouse not found")
        for k, v in data.model_dump(exclude_unset=True).items():
            setattr(wh, k, v)
        await self.db.commit()
        return wh

    # Locations
    async def list_locations(self, warehouse_id: Optional[str] = None):
        return await self.repo.list_locations(warehouse_id)

    async def create_location(self, data: StorageLocationCreate):
        loc = StorageLocation(id=str(uuid4()), **data.model_dump())
        await self.repo.create_location(loc)
        await self.db.commit()
        return await self.repo.get_location(loc.id)

    # Stages
    async def list_stages(self, active_only: bool = False):
        return await self.repo.list_stages(active_only)

    async def create_stage(self, data: ProductionStageMasterCreate):
        st = ProductionStageMaster(id=str(uuid4()), **data.model_dump())
        await self.repo.create_stage(st)
        await self.db.commit()
        return st

    async def update_stage(self, stage_id: str, data: ProductionStageMasterUpdate):
        st = await self.repo.get_stage(stage_id)
        if not st:
            raise NotFoundError("Stage not found")
        for k, v in data.model_dump(exclude_unset=True).items():
            setattr(st, k, v)
        await self.db.commit()
        return st

    # Dropdowns
    async def get_distinct_grades(self) -> list[str]:
        return await self.repo.get_distinct_grades()

    async def get_distinct_sizes(self) -> list[str]:
        return await self.repo.get_distinct_sizes()

    async def list_materials_dropdown(self) -> list[dict]:
        materials = await self.repo.list_materials_dropdown()
        return [
            {
                "id": m.id,
                "code": m.code,
                "name": m.name,
                "grade": m.grade,
                "size": m.size,
                "unit": m.unit.symbol if m.unit else "NOS",
                "minimum_stock": m.minimum_stock,
            }
            for m in materials
        ]

