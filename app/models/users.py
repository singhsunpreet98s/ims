from app.models.base import BaseModel, BaseModelWithTimestamps
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.roles import Role
from sqlalchemy import Enum,ForeignKey

class User(BaseModel,BaseModelWithTimestamps):
      __tablename__ = "users"
   
      id: Mapped[int] = mapped_column(primary_key=True)
      first_name: Mapped[str] = mapped_column( nullable=False,max_length=50)
      last_name: Mapped[str] = mapped_column( nullable=False,max_length=50)
      email: Mapped[str] = mapped_column(unique=True, nullable=False,max_length=100)
      password_hash: Mapped[str] = mapped_column(nullable=False,max_length=255)
      role_id : Mapped[int] = mapped_column(ForeignKey("roles.id"),index=True)

      role: Mapped[Role] = relationship(lazy="joined")
