from sqlalchemy import case, func, select

from app.models.inventory import Inventory
from app.models.warehouses import Warehouse
from app.repositories.base import BaseRepository


class WarehouseRepository(BaseRepository[Warehouse]):
    def __init__(self, session):
        super().__init__(Warehouse, session)

    def _with_totals(self):
        return (
            select(
                Warehouse,
                # CASE instead of FILTER (WHERE ...): MySQL does not support FILTER.
                func.coalesce(func.sum(case((Inventory.quantity > 0, 1), else_=0)), 0).label("sku_count"),
                func.coalesce(func.sum(Inventory.quantity), 0).label("total_units"),
            )
            .outerjoin(Inventory, Inventory.warehouse_id == Warehouse.id)
            .group_by(Warehouse.id)
        )

    @staticmethod
    def _row(w: Warehouse, sku_count, total_units) -> dict:
        return {
            "id": w.id,
            "name": w.name,
            "location": w.location,
            "sku_count": int(sku_count),
            "total_units": int(total_units),
            "created_at": w.created_at,
        }

    async def list_with_totals(self) -> list[dict]:
        rows = (await self.session.execute(self._with_totals().order_by(Warehouse.name))).all()
        return [self._row(*r) for r in rows]

    async def get_with_totals(self, id: int) -> dict | None:
        row = (await self.session.execute(self._with_totals().where(Warehouse.id == id))).first()
        return self._row(*row) if row else None

    async def get_by_name(self, name: str) -> Warehouse | None:
        return await self.session.scalar(select(Warehouse).where(Warehouse.name == name))
