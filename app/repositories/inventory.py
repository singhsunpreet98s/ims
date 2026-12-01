from sqlalchemy import select

from app.models.inventory import Inventory
from app.models.products import Product
from app.models.warehouses import Warehouse
from app.repositories.base import BaseRepository


class InventoryRepository(BaseRepository[Inventory]):
    def __init__(self, session):
        super().__init__(Inventory, session)

    @staticmethod
    def to_dict(inv: Inventory, p: Product, w: Warehouse) -> dict:
        return {
            "product_id": p.id,
            "product_name": p.name,
            "sku": p.sku,
            "reorder_level": p.reorder_level,
            "warehouse_id": w.id,
            "warehouse_name": w.name,
            "quantity": inv.quantity,
        }

    async def list_items(self, warehouse_id: int | None = None, product_id: int | None = None) -> list[dict]:
        stmt = (
            select(Inventory, Product, Warehouse)
            .join(Product, Product.id == Inventory.product_id)
            .join(Warehouse, Warehouse.id == Inventory.warehouse_id)
            .order_by(Product.name, Warehouse.name)
        )
        if warehouse_id is not None:
            stmt = stmt.where(Inventory.warehouse_id == warehouse_id)
        if product_id is not None:
            stmt = stmt.where(Inventory.product_id == product_id)
        return [self.to_dict(*r) for r in (await self.session.execute(stmt)).all()]

    async def get(self, product_id: int, warehouse_id: int) -> Inventory | None:
        return await self.session.scalar(
            select(Inventory).where(Inventory.product_id == product_id, Inventory.warehouse_id == warehouse_id)
        )
