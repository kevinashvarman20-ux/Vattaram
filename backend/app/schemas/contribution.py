from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.models.enums import VerificationStatus


class ContributionCreateRequest(BaseModel):
    expression: str = Field(..., min_length=1, max_length=160)
    product_id: str = Field(..., min_length=1)
    district_id: str | None = None
    language: Literal["ta", "en"] = "ta"
    description: str = Field(default="", max_length=1000)


class ContributionResponse(BaseModel):
    id: str
    farmer_id: str
    expression: str
    normalized_expression: str
    product_id: str
    district_id: str | None = None
    language: Literal["ta", "en"]
    description: str
    status: VerificationStatus
    reviewer_id: str | None = None
    reviewer_notes: str | None = None
    submitted_at: datetime | None = None
    reviewed_at: datetime | None = None
