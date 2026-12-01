from sqlalchemy import select

from app.models.inventory import StockMovement
from app.models.products import Product
from app.models.users import User
from app.models.warehouses import Warehouse
from app.repositories.base import BaseRepository


class MovementRepository(BaseRepository[StockMovement]):
    def __init__(self, session):
        super().__init__(StockMovement, session)

    async def list_with_names(
        self, product_id: int | None = None, warehouse_id: int | None = None, limit: int = 200
    ) -> list[dict]:
        stmt = (
            select(StockMovement, Product.name, Warehouse.name, User.first_name, User.last_name)
            .join(Product, Product.id == StockMovement.product_id)
            .join(Warehouse, Warehouse.id == StockMovement.warehouse_id)
            .join(User, User.id == StockMovement.user_id)
            .order_by(StockMovement.created_at.desc(), StockMovement.id.desc())
            .limit(limit)
        )
        if product_id is not None:
            stmt = stmt.where(StockMovement.product_id == product_id)
        if warehouse_id is not None:
            stmt = stmt.where(StockMovement.warehouse_id == warehouse_id)
        rows = (await self.session.execute(stmt)).all()
        return [
            {
                "id": m.id,
                "product_id": m.product_id,
                "product_name": pname,
                "warehouse_id": m.warehouse_id,
                "warehouse_name": wname,
                "type": m.type,
                "quantity": m.quantity,
                "note": m.note,
                "user_name": f"{first} {last}",
                "created_at": m.created_at,
            }
            for m, pname, wname, first, last in rows
        ]
