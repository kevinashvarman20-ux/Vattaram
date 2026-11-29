from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.models.enums import ExpressionType, VerificationStatus


class VocabularyStatusUpdateRequest(BaseModel):
    status: VerificationStatus
    notes: str = Field(default="", max_length=1000)


class RegionalNameResponse(BaseModel):
    id: str
    product_id: str
    district_id: str | None = None
    expression: str
    normalized_expression: str
    language: Literal["ta", "en"]
    expression_type: ExpressionType
    verification_status: VerificationStatus
    source: str
    is_seed_data: bool = False
    verification_notes: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
