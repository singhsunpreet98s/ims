from sqlalchemy.orm import Mapped,mapped_column,relationship
from sqlalchemy import Boolean,ForeignKey,String, UniqueConstraint

from app.models.base import BaseModel,BaseModelWithTimestamps


class RolePermissions(BaseModel):
   __tablename__ = "role_permissions"

   role_id: Mapped[int] = mapped_column(
      ForeignKey("roles.id", ondelete="CASCADE"), primary_key=True
   )
   permission: Mapped[str] = mapped_column(String(100),primary_key=True)
   role: Mapped["Role"] = relationship(
        back_populates="permissions"
    )
class Role(BaseModel,BaseModelWithTimestamps):
   __tablename__ = "roles"
   id : Mapped[int] = mapped_column(primary_key=True,autoincrement=True)
   name: Mapped[String] = mapped_column(String(50))
   description : Mapped[String] = mapped_column(String(255))
   is_system : Mapped[Boolean] = mapped_column(Boolean, default=False)

   permissions : Mapped[list[RolePermissions]] = relationship(
      lazy="selectin",
      back_populates="role",
      cascade="all, delete-orphan",
      passive_deletes=True,
   )

   @property
   def permission_set(self) -> set[str]:
        return {p.permission for p in self.permissions}