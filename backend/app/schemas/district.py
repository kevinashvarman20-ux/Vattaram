from datetime import datetime

from pydantic import BaseModel


class DistrictResponse(BaseModel):
    id: str
    name: str
    name_ta: str | None = None
    state: str
    is_active: bool = True
    created_at: datetime | None = None
