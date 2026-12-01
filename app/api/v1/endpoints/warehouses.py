from fastapi import APIRouter

from app.api.v1.deps import Requires, WarehouseServiceDependency
from app.core.permissions import Permission
from app.schemas.warehouse import WarehouseCreate, WarehouseResponse

router = APIRouter(prefix="/warehouses", tags=["Warehouses"])


@router.get("", response_model=list[WarehouseResponse])
async def list_warehouses(
    service: WarehouseServiceDependency,
    _: Requires(Permission.WAREHOUSE_READ),  # type: ignore
):
    return await service.list()


@router.get("/{id}", response_model=WarehouseResponse)
async def get_warehouse(
    id: int,
    service: WarehouseServiceDependency,
    _: Requires(Permission.WAREHOUSE_READ),  # type: ignore
):
    return await service.get(id)


@router.post("", response_model=WarehouseResponse, status_code=201)
async def create_warehouse(
    data: WarehouseCreate,
    service: WarehouseServiceDependency,
    _: Requires(Permission.WAREHOUSE_CREATE),  # type: ignore
):
    return await service.create(data)
