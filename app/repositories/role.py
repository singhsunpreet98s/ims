from app.repositories.base import BaseRepository
from app.models.roles import Role,RolePermissions
from sqlalchemy import select
from collections.abc import Iterable

class RoleRepository(BaseRepository[Role]):
   def __init__(self, AsyncSession):
      super().__init__(Role,AsyncSession)

   async def get_by_name(self,name: str) -> Role | None :
      return await self.session.scalar(select(Role).where(Role.name == name))

   async def get_all(self) -> list[Role] :
      result = await self.session.scalars(select(Role))
      return result.all()

   async def add_with_permissions(self,
      name: str,
      desc: str | None,
      permissions: Iterable[str],
      is_system:bool =  False) -> Role :
      return await self.create(Role(name = name,
         desc =  desc,
         is_system = is_system,
         permissions = [RolePermissions(permissions= p) for p in sorted(set(permissions))]
         ))

   async def replace_permissions(self, role: Role, permissions: Iterable[str]) -> Role:
        role.permissions = [RolePermissions(permission=p) for p in sorted(set(permissions))]
        await self.session.flush()
        await self.session.refresh(role, ["permissions"])
        return role