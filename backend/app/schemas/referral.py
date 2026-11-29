from datetime import datetime

from pydantic import BaseModel, Field

from app.models.enums import KnowledgeCategory, ReferralPriority, ReferralStatus


class ReferralCreateRequest(BaseModel):
    query: str = Field(..., min_length=5, max_length=2000)
    category: KnowledgeCategory
    district_id: str | None = None
    priority: ReferralPriority = ReferralPriority.NORMAL


class ReferralRespondRequest(BaseModel):
    expert_response: str = Field(..., min_length=5, max_length=3000)


class ReferralResponse(BaseModel):
    id: str
    farmer_id: str
    expert_id: str | None = None
    query: str
    category: KnowledgeCategory
    district_id: str | None = None
    priority: ReferralPriority
    status: ReferralStatus
    expert_response: str | None = None
    created_at: datetime | None = None
    resolved_at: datetime | None = None
