from fastapi import APIRouter
from app.api.v1.endpoints import auth, health, user, products, inventory, warehouses

api_router = APIRouter()

api_router.include_router(auth.router)
api_router.include_router(health.router)
api_router.include_router(user.router)
api_router.include_router(warehouses.router)
api_router.include_router(products.router)
api_router.include_router(inventory.router)