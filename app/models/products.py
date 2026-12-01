from decimal import Decimal

from sqlalchemy import Integer, Numeric, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import BaseModel, BaseModelWithTimestamps


class Product(BaseModel, BaseModelWithTimestamps):
    """Catalogue entry. Stock lives in `inventory` (per warehouse), not here."""

    __tablename__ = "products"

    id: Mapped[int] = mapped_column(primary_key=True)
    sku: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(100), nullable=False, server_default="General")
    unit_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    # Alert threshold, compared against the product's total across all warehouses.
    reorder_level: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("10"))
