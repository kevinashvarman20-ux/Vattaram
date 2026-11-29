from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

ProductCategory = Literal[
    "oilseed_crop",
    "cereal_crop",
    "fruit_crop",
    "spice_crop",
    "pulse_crop",
    "vegetable_crop",
    "other",
]


class ProductResponse(BaseModel):
    id: str
    code: str | None = None
    standard_name_en: str
    standard_name_ta: str
    category: ProductCategory
    description_en: str = ""
    description_ta: str = ""
    image_url: str | None = None
    is_active: bool = True
    created_at: datetime | None = None
    updated_at: datetime | None = None


class ProductCreateRequest(BaseModel):
    code: str | None = Field(default=None, max_length=40)
    standard_name_en: str = Field(..., min_length=1, max_length=120)
    standard_name_ta: str = Field(..., min_length=1, max_length=120)
    category: ProductCategory
    description_en: str = ""
    description_ta: str = ""
    image_url: str | None = None
    is_active: bool = True


class ProductUpdateRequest(BaseModel):
    code: str | None = Field(default=None, max_length=40)
    standard_name_en: str | None = Field(default=None, min_length=1, max_length=120)
    standard_name_ta: str | None = Field(default=None, min_length=1, max_length=120)
    category: ProductCategory | None = None
    description_en: str | None = None
    description_ta: str | None = None
    image_url: str | None = None
    is_active: bool | None = None
