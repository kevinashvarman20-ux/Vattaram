from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import UserRole


class ProfileResponse(BaseModel):
    id: str
    full_name: str
    phone: str | None = None
    email: str | None = None
    role: UserRole
    district_id: str | None = None
    preferred_language: Literal["ta", "en"] = "ta"
    speech_language: Literal["ta-IN", "en-IN"] = "ta-IN"
    is_active: bool = True
    created_at: datetime | None = None
    updated_at: datetime | None = None


class ProfileUpdateRequest(BaseModel):
    """Permitted profile fields; role escalation fields are explicitly forbidden."""

    model_config = ConfigDict(extra="forbid")

    full_name: str | None = Field(default=None, min_length=1, max_length=120)
    phone: str | None = Field(default=None, max_length=25)
    district_id: str | None = None
    preferred_language: Literal["ta", "en"] | None = None
    speech_language: Literal["ta-IN", "en-IN"] | None = None


class AdminFarmerSummaryResponse(BaseModel):
    id: str
    full_name: str
    phone_masked: str
    district_id: str | None = None
    preferred_language: Literal["ta", "en"] = "ta"
    is_active: bool = True
    created_at: datetime | None = None
