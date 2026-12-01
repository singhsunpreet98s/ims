from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class MovementCreate(BaseModel):
    product_id: int
    warehouse_id: int
    type: Literal["in", "out"]
    quantity: int = Field(gt=0)
    note: str = Field(default="", max_length=255)


class MovementResponse(BaseModel):
    id: int
    product_id: int
    product_name: str
    warehouse_id: int
    warehouse_name: str
    type: Literal["in", "out"]
    quantity: int
    note: str
    user_name: str
    created_at: datetime


class InventoryItem(BaseModel):
    """Stock of one product in one warehouse."""

    product_id: int
    product_name: str
    sku: str
    reorder_level: int
    warehouse_id: int
    warehouse_name: str
    quantity: int
