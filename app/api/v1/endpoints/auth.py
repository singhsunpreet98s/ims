from fastapi import APIRouter, Depends, HTTPException, status
from app.api.v1.deps import UserServiceDependency,AuthServiceDependency,CurrentUser
from app.schemas.user import UserCreate, UserCreateResponse,LoginResponse
from app.core.security import create_access_token
router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/login",response_model=LoginResponse)
async def login(email: str, password: str, service: AuthServiceDependency):
    response : UserCreateResponse = await service.login(email, password)
    return response;
   

@router.post("/register",response_model=LoginResponse)
async def register(user: UserCreate, service: AuthServiceDependency):
   
   return await service.register(user)

@router.get("/me")
async def get(user: CurrentUser):
    return {"data":user}

