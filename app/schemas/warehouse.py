from datetime import datetime

from pydantic import BaseModel, Field


class WarehouseCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    location: str = Field(default="", max_length=255)


class WarehouseResponse(BaseModel):
    id: int
    name: str
    location: str
    sku_count: int = Field(description="Distinct products with stock on hand here")
    total_units: int
    created_at: datetime
