from app.core.exceptions import ConflictError, NotFoundError
from app.models.inventory import Inventory, StockMovement
from app.repositories.inventory import InventoryRepository
from app.repositories.movement import MovementRepository
from app.repositories.product import ProductRepository
from app.repositories.warehouse import WarehouseRepository
from app.schemas.inventory import MovementCreate


class InventoryService:
    def __init__(
        self,
        products: ProductRepository,
        warehouses: WarehouseRepository,
        inventory: InventoryRepository,
        movements: MovementRepository,
    ):
        self.products = products
        self.warehouses = warehouses
        self.inventory = inventory
        self.movements = movements

    async def list_items(self, warehouse_id: int | None, product_id: int | None) -> list[dict]:
        return await self.inventory.list_items(warehouse_id=warehouse_id, product_id=product_id)

    async def list_movements(self, product_id: int | None, warehouse_id: int | None, limit: int) -> list[dict]:
        return await self.movements.list_with_names(product_id=product_id, warehouse_id=warehouse_id, limit=limit)

    async def move_stock(self, data: MovementCreate, user_id: int) -> dict:
        """Add ('in') or remove ('out') stock of a product in a warehouse; creates the inventory row on first add."""
        session = self.inventory.session
        # Locking the product row serialises all stock changes for it (including first-time row creation).
        product = await self.products.get_for_update(data.product_id)
        if product is None:
            raise NotFoundError("Product not found")
        warehouse = await self.warehouses.get_by_id(data.warehouse_id)
        if warehouse is None:
            raise NotFoundError("Warehouse not found")

        item = await self.inventory.get(data.product_id, data.warehouse_id)
        on_hand = item.quantity if item else 0
        if data.type == "out" and data.quantity > on_hand:
            raise ConflictError(f"Insufficient stock in {warehouse.name}: only {on_hand} available")

        if item is None:
            item = Inventory(product_id=product.id, warehouse_id=warehouse.id, quantity=0)
            session.add(item)
        item.quantity = on_hand + (data.quantity if data.type == "in" else -data.quantity)
        session.add(
            StockMovement(
                product_id=product.id,
                warehouse_id=warehouse.id,
                user_id=user_id,
                type=data.type,
                quantity=data.quantity,
                note=data.note.strip(),
            )
        )
        await session.commit()
        return self.inventory.to_dict(item, product, warehouse)
