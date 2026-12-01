from sqlalchemy.exc import IntegrityError

from app.core.exceptions import ConflictError, NotFoundError
from app.models.warehouses import Warehouse
from app.repositories.warehouse import WarehouseRepository
from app.schemas.warehouse import WarehouseCreate


class WarehouseService:
    def __init__(self, repo: WarehouseRepository):
        self.repo = repo

    async def list(self) -> list[dict]:
        return await self.repo.list_with_totals()

    async def get(self, id: int) -> dict:
        warehouse = await self.repo.get_with_totals(id)
        if warehouse is None:
            raise NotFoundError("Warehouse not found")
        return warehouse

    async def create(self, data: WarehouseCreate) -> dict:
        name = data.name.strip()
        if await self.repo.get_by_name(name):
            raise ConflictError("A warehouse with this name already exists")
        try:
            warehouse = await self.repo.create(Warehouse(name=name, location=data.location.strip()))
        except IntegrityError:
            await self.repo.session.rollback()
            raise ConflictError("A warehouse with this name already exists")
        return await self.get(warehouse.id)
