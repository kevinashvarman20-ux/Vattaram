from datetime import datetime

from pydantic import BaseModel, Field

from app.models.enums import VerificationStatus


class VerificationDecisionRequest(BaseModel):
    notes: str = Field(default="", max_length=1000)


class VerificationLogResponse(BaseModel):
    id: str
    regional_name_id: str | None = None
    contribution_id: str | None = None
    reviewer_id: str
    previous_status: VerificationStatus
    new_status: VerificationStatus
    notes: str
    expression: str | None = None
    product_id: str | None = None
    created_at: datetime | None = None


class VerificationResultResponse(BaseModel):
    contribution_id: str
    previous_status: VerificationStatus
    new_status: VerificationStatus
    reviewer_id: str
    notes: str
    regional_name_id: str | None = None
