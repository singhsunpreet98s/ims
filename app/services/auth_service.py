from app.core.exceptions import AppError, ConflictError
from app.repositories.user import UserRepository
from app.schemas.user import LoginResponse, UserCreate, UserCreateResponse
from app.models.users import User
from app.core.security import create_access_token, verify_password, hash_password
class AuthService:
   def __init__(self, repo: UserRepository):
      self.repo = repo

   async def register(self, user: UserCreate) -> LoginResponse:
      existing_user = await self.repo.get_by_email(user.email)
      if existing_user:
         raise ConflictError("User with this email already exists")
      password_hash = hash_password(user.password)
      new_user = await self.repo.create(User(email=user.email,first_name=user.first_name,last_name=user.last_name, password_hash=password_hash,role_id=user.role_id))
      token = create_access_token(data={"id":new_user.id,"email": new_user.email, "role": new_user.role_id})
      return LoginResponse(
         token=token,
         user = UserCreateResponse(
            id=new_user.id,
            email=new_user.email,
            first_name=new_user.first_name,
            last_name=new_user.last_name,
            role_id=new_user.role_id
         )
      )

   async def login(self, email: str, password: str) -> LoginResponse:
      user = await self.repo.get_by_email(email)
      if not user:
         raise AppError("Invalid email or password")

      if not verify_password(password, user.password_hash):
         raise AppError("Invalid email or password")

      token = create_access_token(data={"id":user.id,"email": user.email, "role": user.role_id})
      return LoginResponse(
         token=token,
         user = UserCreateResponse(
            id=user.id,
            email=user.email,
            first_name=user.first_name,
            last_name=user.last_name,
            role_id =user.role_id
         )
      )
   