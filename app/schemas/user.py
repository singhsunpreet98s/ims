from datetime import datetime
from pydantic import BaseModel, EmailStr, Field

from app.models.roles import Role
class UserCreate(BaseModel):
   email: EmailStr = Field(min_length=3, max_length=100)
   password: str = Field(min_length=6, max_length=100)
   first_name: str = Field(min_length=1, max_length=50)
   last_name: str = Field(min_length=1, max_length=50)
   role_id : int 

class UserCreateResponse(BaseModel):
   id: int
   email: EmailStr
   first_name: str
   last_name: str
   role_id: int

class LoginResponse(BaseModel):
   token: str
   token_type: str = "bearer"
   expires_in: int = 3600
   user : UserCreateResponse

class SessionUser(BaseModel):
   id: int
   email: EmailStr
   first_name: str
   last_name: str
   role_id: int