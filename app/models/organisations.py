from app.models.base import BaseModel
from sqlalchemy.orm import Mapped, mapped_column
from app.models.base import BaseModel, BaseModelWithTimestamps
class Organisation(BaseModel, BaseModelWithTimestamps):
    __tablename__ = "organisations"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(unique=True, nullable=False,max_length=100)
