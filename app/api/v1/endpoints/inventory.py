from fastapi import APIRouter, Query

from app.api.v1.deps import InventoryServiceDependency, Requires
from app.core.permissions import Permission
from app.schemas.inventory import InventoryItem, MovementCreate, MovementResponse

router = APIRouter(prefix="/inventory", tags=["Inventory"])


@router.get("", response_model=list[InventoryItem])
async def list_inventory(
    service: InventoryServiceDependency,
    _: Requires(Permission.INVENTORY_READ),  # type: ignore
    warehouse_id: int | None = None,
    product_id: int | None = None,
):
    """Stock per product per warehouse (only combinations that have an inventory row)."""
    return await service.list_items(warehouse_id, product_id)


@router.get("/movements", response_model=list[MovementResponse])
async def list_movements(
    service: InventoryServiceDependency,
    _: Requires(Permission.INVENTORY_READ),  # type: ignore
    product_id: int | None = None,
    warehouse_id: int | None = None,
    limit: int = Query(default=200, ge=1, le=1000),
):
    return await service.list_movements(product_id, warehouse_id, limit)


@router.post("/movements", response_model=InventoryItem, status_code=201)
async def move_stock(
    data: MovementCreate,
    service: InventoryServiceDependency,
    user: Requires(Permission.INVENTORY_CREATE),  # type: ignore
):
    """Add (type='in') or remove (type='out') stock in a warehouse. Returns the updated inventory row."""
    return await service.move_stock(data, user_id=user.id)
