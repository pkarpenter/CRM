"""
Masters Module — Repository
"""

from typing import Optional
from sqlalchemy import func, select, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.masters.models import (
    MaterialCategory,
    Unit,
    Material,
    Supplier,
    Warehouse,
    StorageLocation,
    ProductionStageMaster,
)


class MasterRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    # MaterialCategory
    async def list_categories(self, active_only: bool = False) -> list[MaterialCategory]:
        query = select(MaterialCategory).where(MaterialCategory.is_deleted.is_(False))
        if active_only:
            query = query.where(MaterialCategory.is_active.is_(True))
        result = await self.db.execute(query.order_by(MaterialCategory.name.asc()))
        return list(result.scalars().all())

    async def get_category(self, category_id: str) -> Optional[MaterialCategory]:
        result = await self.db.execute(
            select(MaterialCategory).where(MaterialCategory.id == category_id, MaterialCategory.is_deleted.is_(False))
        )
        return result.scalar_one_or_none()

    async def create_category(self, cat: MaterialCategory) -> MaterialCategory:
        self.db.add(cat)
        await self.db.flush()
        return cat

    # Unit
    async def list_units(self, active_only: bool = False) -> list[Unit]:
        query = select(Unit).where(Unit.is_deleted.is_(False))
        if active_only:
            query = query.where(Unit.is_active.is_(True))
        result = await self.db.execute(query.order_by(Unit.name.asc()))
        return list(result.scalars().all())

    async def get_unit(self, unit_id: str) -> Optional[Unit]:
        result = await self.db.execute(select(Unit).where(Unit.id == unit_id, Unit.is_deleted.is_(False)))
        return result.scalar_one_or_none()

    async def create_unit(self, unit: Unit) -> Unit:
        self.db.add(unit)
        await self.db.flush()
        return unit

    # Material
    async def list_materials(
        self,
        offset: int = 0,
        limit: int = 20,
        search: Optional[str] = None,
        category_id: Optional[str] = None,
        active_only: bool = False,
    ) -> tuple[list[Material], int]:
        query = (
            select(Material)
            .options(selectinload(Material.category), selectinload(Material.unit))
            .where(Material.is_deleted.is_(False))
        )
        if active_only:
            query = query.where(Material.is_active.is_(True))
        if category_id:
            query = query.where(Material.category_id == category_id)
        if search:
            pat = f"%{search.lower()}%"
            query = query.where(
                or_(
                    func.lower(Material.name).like(pat),
                    func.lower(Material.code).like(pat),
                    func.lower(Material.grade).like(pat),
                )
            )

        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        result = await self.db.execute(query.order_by(Material.name.asc()).offset(offset).limit(limit))
        return list(result.scalars().all()), total

    async def get_material(self, material_id: str) -> Optional[Material]:
        result = await self.db.execute(
            select(Material)
            .options(selectinload(Material.category), selectinload(Material.unit))
            .where(Material.id == material_id, Material.is_deleted.is_(False))
        )
        return result.scalar_one_or_none()

    async def get_material_by_code(self, code: str) -> Optional[Material]:
        result = await self.db.execute(
            select(Material).where(Material.code == code, Material.is_deleted.is_(False))
        )
        return result.scalar_one_or_none()

    async def create_material(self, mat: Material) -> Material:
        self.db.add(mat)
        await self.db.flush()
        return mat

    # Supplier
    async def list_suppliers(
        self,
        offset: int = 0,
        limit: int = 20,
        search: Optional[str] = None,
        active_only: bool = False,
    ) -> tuple[list[Supplier], int]:
        query = select(Supplier).where(Supplier.is_deleted.is_(False))
        if active_only:
            query = query.where(Supplier.is_active.is_(True))
        if search:
            pat = f"%{search.lower()}%"
            query = query.where(
                or_(
                    func.lower(Supplier.name).like(pat),
                    func.lower(Supplier.contact_person).like(pat),
                    func.lower(Supplier.gst_number).like(pat),
                )
            )

        count_query = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_query)).scalar_one()

        result = await self.db.execute(query.order_by(Supplier.name.asc()).offset(offset).limit(limit))
        return list(result.scalars().all()), total

    async def get_supplier(self, supplier_id: str) -> Optional[Supplier]:
        result = await self.db.execute(
            select(Supplier).where(Supplier.id == supplier_id, Supplier.is_deleted.is_(False))
        )
        return result.scalar_one_or_none()

    async def create_supplier(self, sup: Supplier) -> Supplier:
        self.db.add(sup)
        await self.db.flush()
        return sup

    # Warehouse
    async def list_warehouses(self, active_only: bool = False) -> list[Warehouse]:
        query = select(Warehouse).where(Warehouse.is_deleted.is_(False))
        if active_only:
            query = query.where(Warehouse.is_active.is_(True))
        result = await self.db.execute(query.order_by(Warehouse.name.asc()))
        return list(result.scalars().all())

    async def get_warehouse(self, wh_id: str) -> Optional[Warehouse]:
        result = await self.db.execute(
            select(Warehouse).where(Warehouse.id == wh_id, Warehouse.is_deleted.is_(False))
        )
        return result.scalar_one_or_none()

    async def create_warehouse(self, wh: Warehouse) -> Warehouse:
        self.db.add(wh)
        await self.db.flush()
        return wh

    # StorageLocation
    async def list_locations(self, warehouse_id: Optional[str] = None) -> list[StorageLocation]:
        query = (
            select(StorageLocation)
            .options(selectinload(StorageLocation.warehouse))
            .where(StorageLocation.is_deleted.is_(False))
        )
        if warehouse_id:
            query = query.where(StorageLocation.warehouse_id == warehouse_id)
        result = await self.db.execute(query.order_by(StorageLocation.code.asc()))
        return list(result.scalars().all())

    async def get_location(self, loc_id: str) -> Optional[StorageLocation]:
        result = await self.db.execute(
            select(StorageLocation)
            .options(selectinload(StorageLocation.warehouse))
            .where(StorageLocation.id == loc_id, StorageLocation.is_deleted.is_(False))
        )
        return result.scalar_one_or_none()

    async def create_location(self, loc: StorageLocation) -> StorageLocation:
        self.db.add(loc)
        await self.db.flush()
        return loc

    # ProductionStageMaster
    async def list_stages(self, active_only: bool = False) -> list[ProductionStageMaster]:
        query = select(ProductionStageMaster).where(ProductionStageMaster.is_deleted.is_(False))
        if active_only:
            query = query.where(ProductionStageMaster.is_active.is_(True))
        result = await self.db.execute(query.order_by(ProductionStageMaster.sequence.asc()))
        return list(result.scalars().all())

    async def get_stage(self, stage_id: str) -> Optional[ProductionStageMaster]:
        result = await self.db.execute(
            select(ProductionStageMaster).where(
                ProductionStageMaster.id == stage_id, ProductionStageMaster.is_deleted.is_(False)
            )
        )
        return result.scalar_one_or_none()

    async def create_stage(self, stage: ProductionStageMaster) -> ProductionStageMaster:
        self.db.add(stage)
        await self.db.flush()
        return stage

    # Dropdowns for BOM / Masters
    async def get_distinct_grades(self) -> list[str]:
        query = (
            select(Material.grade)
            .where(Material.is_deleted.is_(False), Material.grade.isnot(None), Material.grade != "")
            .distinct()
            .order_by(Material.grade.asc())
        )
        result = await self.db.execute(query)
        db_grades = [r[0] for r in result.all() if r[0]]
        defaults = [
            "SA516 Gr 70", "SS304", "SS304L", "SS316", "SS316L",
            "ASTM A105", "IS 2062 Gr B", "Ti-6Al-4V Gr 5", "Hastelloy C-276", "Inconel 625",
        ]
        combined = sorted(list(set(db_grades + defaults)))
        return combined

    async def get_distinct_sizes(self) -> list[str]:
        query = (
            select(Material.size)
            .where(Material.is_deleted.is_(False), Material.size.isnot(None), Material.size != "")
            .distinct()
            .order_by(Material.size.asc())
        )
        result = await self.db.execute(query)
        db_sizes = [r[0] for r in result.all() if r[0]]
        defaults = [
            "12mm Thk", "16mm Thk", "20mm Thk", "25mm Thk", "32mm Thk",
            "40mm Thk", "50mm Thk", "12-inch 150#", "6-inch 300#", "4.0mm", "50mm NB Sch 40",
        ]
        combined = sorted(list(set(db_sizes + defaults)))
        return combined

    async def list_materials_dropdown(self) -> list[Material]:
        query = (
            select(Material)
            .options(selectinload(Material.unit))
            .where(Material.is_deleted.is_(False), Material.is_active.is_(True))
            .order_by(Material.name.asc())
        )
        result = await self.db.execute(query)
        return list(result.scalars().all())

