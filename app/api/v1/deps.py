from typing import Annotated

from fastapi import Depends, FastAPI
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_session
from app.services.user_service import UserService

from app.repositories.user import UserRepository
from app.services.auth_service import AuthService
from app.core.config import settings
from app.models.users import User
from app.core.security import decode_access_token
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jwt import PyJWTError
from app.core.exceptions import UnauthorizedError,ForbiddenError
from app.schemas.user import SessionUser
from app.repositories.role import RoleRepository
from app.core.permissions import Permission
from app.repositories.product import ProductRepository
from app.repositories.movement import MovementRepository
from app.services.product_service import ProductService
from app.services.inventory_service import InventoryService
from app.repositories.warehouse import WarehouseRepository
from app.repositories.inventory import InventoryRepository
from app.services.warehouse_service import WarehouseService
import logging


http_bearer = HTTPBearer()
SessionDependency = Annotated[AsyncSession, Depends(get_session)]

def get_user_service(session: SessionDependency) -> UserService:
    return UserService(UserRepository(session),RoleRepository(session))

def get_product_service(session: SessionDependency) -> ProductService:
    return ProductService(ProductRepository(session))

def get_warehouse_service(session: SessionDependency) -> WarehouseService:
    return WarehouseService(WarehouseRepository(session))

def get_inventory_service(session: SessionDependency) -> InventoryService:
    return InventoryService(
        ProductRepository(session), WarehouseRepository(session),
        InventoryRepository(session), MovementRepository(session),
    )

def get_auth_service(session: SessionDependency) -> AuthService:
    return AuthService(UserRepository(session))

def require_permission(*permissions:Permission):
    needed = {p.value for p in permissions}

    async def checker(user: CurrentUserRaw) -> User:
        if not needed <= user.role.permission_set:
            raise ForbiddenError("You dont have permission to perform this action")
        return user
    return checker

def Requires(*permissions:Permission):
    return Annotated[User,Depends(require_permission(*permissions))]


async def get_current_user(credentials: Annotated[HTTPAuthorizationCredentials,Depends(http_bearer)],service: UserServiceDependency) -> User :
    try:
        token = credentials.credentials
        user_id =  int(decode_access_token(token=token)['id'])
        logging.info(user_id)
    except(PyJWTError,KeyError,ValueError):
        raise UnauthorizedError("Invalid or expired token 1")

    user = await service.get(id=user_id);
    if not user:
        raise UnauthorizedError("Invalid or expired token")
    return SessionUser(id = user.id,
                      email=user.email,
                      first_name=user.first_name,
                        last_name=user.last_name,
                          role_id= user.role_id)

async def get_current_user_raw(credentials: Annotated[HTTPAuthorizationCredentials,Depends(http_bearer)],service: UserServiceDependency) -> User :
    try:
        token = credentials.credentials
        user_id =  int(decode_access_token(token=token)['id'])
        logging.info(user_id)
    except(PyJWTError,KeyError,ValueError):
        raise UnauthorizedError("Invalid or expired token 1")

    user = await service.get(id=user_id);
    if not user:
        raise UnauthorizedError("Invalid or expired token")
    return user

UserServiceDependency = Annotated[UserService, Depends(get_user_service)]
ProductServiceDependency = Annotated[ProductService, Depends(get_product_service)]
InventoryServiceDependency = Annotated[InventoryService, Depends(get_inventory_service)]
WarehouseServiceDependency = Annotated[WarehouseService, Depends(get_warehouse_service)]
AuthServiceDependency = Annotated[AuthService,Depends(get_auth_service)]
CurrentUser = Annotated[User,Depends(get_current_user)]
CurrentUserRaw = Annotated[User,Depends(get_current_user_raw)]



