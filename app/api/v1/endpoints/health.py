from fastapi import APIRouter, Depends, HTTPException, status
from app.api.v1.deps import Requires
from app.core.permissions import Permission

router = APIRouter(prefix="/health", tags=["Health Check"])

@router.get("/health")
def health_check():
    return {"message": "Service is running"}

@router.get("permission_check")
def permission_check(user: Requires(Permission.USER_READ)): # type: ignore
    return {"message":"checked"}