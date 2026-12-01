from fastapi import APIRouter

from app.api.v1.deps import Requires, UserServiceDependency
from app.core.permissions import Permission
from app.schemas.role import CreateRole
from app.schemas.user import UserCreate, UserCreateResponse


router = APIRouter(prefix="/user",tags=["Users"])

@router.get(path="", response_model=list[UserCreateResponse])
async def list_users(service: UserServiceDependency, _: Requires(Permission.USER_READ)):  # type: ignore
   return await service.list()

@router.post(path="", response_model=UserCreateResponse, status_code=201)
async def create_user(user: UserCreate, service: UserServiceDependency, _: Requires(Permission.USER_CREATE)):  # type: ignore
   return await service.create_user(user)

@router.get(path="/roles")
async def get_roles(service : UserServiceDependency):
   return await service.get_roles()

@router.post(path="/roles")
async def create_role(role: CreateRole, service: UserServiceDependency, _: Requires(Permission.USER_CREATE)):  # type: ignore
   return await service.create_role(role)

@router.put(path="/roles/{id}/permissions")
async def update_permissions(id : int, permisions : list[str],service: UserServiceDependency, _: Requires(Permission.USER_CREATE)):  # type: ignore
   return await service.update_permissions(id,permisions)
