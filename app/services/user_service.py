from app.repositories.user import UserRepository
from app.schemas.user import UserCreate
from app.models.roles import Role
from app.models.users import User
from app.repositories.role import RoleRepository
from app.core.security import hash_password
from app.schemas.role import CreateRole
from app.core.exceptions import NotFoundError,ConflictError
from app.core.permissions import get_permissions_by_name

class UserService:
   def __init__(self, repo:UserRepository,role_repo:RoleRepository):
      self.repo = repo
      self.role_repo =  role_repo

   async def create(self,user:UserCreate):
      model = User(
         email=user.email,
         first_name=user.first_name,
         last_name=user.last_name,
         password_hash=hash_password(user.password),
         role_id=user.role_id)

      return await self.repo.create(model)

   async def list(self) -> list[User]:
      return await self.repo.get_all()

   async def create_user(self,user:UserCreate) -> User:
      if await self.repo.get_by_email(user.email):
         raise ConflictError("User with this email already exists")
      if await self.role_repo.get_by_id(user.role_id) is None:
         raise NotFoundError("Role not found")
      return await self.create(user)

   async def get(self,id: int) -> User:
      return await self.repo.get_by_id(id)

   async def get_roles(self) -> list[Role] :
      return await self.role_repo.get_all()

   async def create_role(self,role: CreateRole) -> Role:
      return await self.role_repo.create(Role(
         name = role.name,
         description = role.desc,
         is_system = False
      ))

   async def update_permissions(self,id,permissions) -> Role:
      role = await self.role_repo.get_by_id(id)
      if role is None:
         raise NotFoundError("Role not found")
      unmatched_permissions = set(permissions) - set(get_permissions_by_name());
      if unmatched_permissions :
         raise ConflictError(f"Some permissions are not available in system {", ".join(unmatched_permissions)}")

      return await self.role_repo.replace_permissions(role=role, permissions=permissions)
