from decimal import Decimal

from sqlalchemy.exc import IntegrityError

from app.core.exceptions import ConflictError, NotFoundError
from app.models.products import Product
from app.repositories.product import ProductRepository
from app.schemas.product import ProductCreate, ProductUpdate


class ProductService:
    def __init__(self, repo: ProductRepository):
        self.repo = repo

    async def list(self) -> list[dict]:
        return await self.repo.list_with_totals()

    async def get(self, id: int) -> dict:
        product = await self.repo.get_with_total(id)
        if product is None:
            raise NotFoundError("Product not found")
        return product

    async def create(self, data: ProductCreate) -> dict:
        sku = data.sku.strip()
        if await self.repo.get_by_sku(sku):
            raise ConflictError("A product with this SKU already exists")
        product = Product(
            sku=sku,
            name=data.name.strip(),
            category=data.category.strip(),
            unit_price=Decimal(str(data.unit_price)),
            reorder_level=data.reorder_level,
        )
        try:
            product = await self.repo.create(product)
        except IntegrityError:
            await self.repo.session.rollback()
            raise ConflictError("A product with this SKU already exists")
        return await self.get(product.id)

    async def update(self, id: int, data: ProductUpdate) -> dict:
        product = await self.repo.get_by_id(id)
        if product is None:
            raise NotFoundError("Product not found")
        changes = data.model_dump(exclude_unset=True, exclude_none=True)
        if "sku" in changes:
            changes["sku"] = changes["sku"].strip()
            other = await self.repo.get_by_sku(changes["sku"])
            if other and other.id != id:
                raise ConflictError("A product with this SKU already exists")
        if "unit_price" in changes:
            changes["unit_price"] = Decimal(str(changes["unit_price"]))
        for key, value in changes.items():
            setattr(product, key, value.strip() if isinstance(value, str) else value)
        await self.repo.update(product)
        return await self.get(id)
