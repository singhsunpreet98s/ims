from app.repositories.base import BaseRepository
from app.models.users import User
from sqlalchemy import select

class UserRepository(BaseRepository[User]):
   def __init__(self, AsyncSession):
       super().__init__(User, AsyncSession)

   def get_by_email(self,email : str) -> User | None:
      return self.session.scalar(select(User).where(User.email == email))
