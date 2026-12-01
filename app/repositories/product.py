from sqlalchemy import func, select

from app.models.inventory import Inventory
from app.models.products import Product
from app.repositories.base import BaseRepository


class ProductRepository(BaseRepository[Product]):
    def __init__(self, session):
        super().__init__(Product, session)

    def _with_total(self):
        return (
            select(Product, func.coalesce(func.sum(Inventory.quantity), 0).label("total_quantity"))
            .outerjoin(Inventory, Inventory.product_id == Product.id)
            .group_by(Product.id)
        )

    @staticmethod
    def to_dict(p: Product, total) -> dict:
        return {
            "id": p.id,
            "sku": p.sku,
            "name": p.name,
            "category": p.category,
            "unit_price": p.unit_price,
            "reorder_level": p.reorder_level,
            "total_quantity": int(total),
            "created_at": p.created_at,
        }

    async def list_with_totals(self) -> list[dict]:
        rows = (await self.session.execute(self._with_total().order_by(Product.name))).all()
        return [self.to_dict(*r) for r in rows]

    async def get_with_total(self, id: int) -> dict | None:
        row = (await self.session.execute(self._with_total().where(Product.id == id))).first()
        return self.to_dict(*row) if row else None

    async def get_by_sku(self, sku: str) -> Product | None:
        return await self.session.scalar(select(Product).where(Product.sku == sku))

    async def get_for_update(self, id: int) -> Product | None:
        """Row-locks the product until the transaction ends, serialising stock changes per product."""
        return await self.session.scalar(select(Product).where(Product.id == id).with_for_update())
