from fastapi import APIRouter

from app.api.v1.deps import ProductServiceDependency, Requires
from app.core.permissions import Permission
from app.schemas.product import ProductCreate, ProductResponse, ProductUpdate

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("", response_model=list[ProductResponse])
async def list_products(
    service: ProductServiceDependency,
    _: Requires(Permission.PRODUCT_READ),  # type: ignore
):
    return await service.list()


@router.get("/{id}", response_model=ProductResponse)
async def get_product(
    id: int,
    service: ProductServiceDependency,
    _: Requires(Permission.PRODUCT_READ),  # type: ignore
):
    return await service.get(id)


@router.post("", response_model=ProductResponse, status_code=201)
async def create_product(
    data: ProductCreate,
    service: ProductServiceDependency,
    _: Requires(Permission.PRODUCT_CREATE),  # type: ignore
):
    """Creates a catalogue entry with no stock. Add stock per warehouse via POST /inventory/movements."""
    return await service.create(data)


@router.patch("/{id}", response_model=ProductResponse)
async def update_product(
    id: int,
    data: ProductUpdate,
    service: ProductServiceDependency,
    _: Requires(Permission.PRODUCT_CREATE),  # type: ignore
):
    return await service.update(id, data)
