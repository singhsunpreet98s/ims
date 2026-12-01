from datetime import datetime

from pydantic import BaseModel, Field


class ProductCreate(BaseModel):
    sku: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=255)
    category: str = Field(default="General", min_length=1, max_length=100)
    unit_price: float = Field(ge=0, le=99_999_999.99)
    reorder_level: int = Field(default=10, ge=0)


class ProductUpdate(BaseModel):
    """Partial update. Stock is not editable here: use /inventory/movements."""

    sku: str | None = Field(default=None, min_length=1, max_length=50)
    name: str | None = Field(default=None, min_length=1, max_length=255)
    category: str | None = Field(default=None, min_length=1, max_length=100)
    unit_price: float | None = Field(default=None, ge=0, le=99_999_999.99)
    reorder_level: int | None = Field(default=None, ge=0)


class ProductResponse(BaseModel):
    id: int
    sku: str
    name: str
    category: str
    unit_price: float
    reorder_level: int
    total_quantity: int = Field(description="Sum of on-hand stock across all warehouses")
    created_at: datetime
