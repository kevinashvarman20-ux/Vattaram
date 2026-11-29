from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class ConversationSessionCreateRequest(BaseModel):
    title: str = Field(default="Agricultural Query", max_length=160)
    consent_to_store: bool = False


class ConversationSessionResponse(BaseModel):
    id: str
    farmer_id: str
    title: str
    consent_to_store: bool
    created_at: datetime | None = None
    updated_at: datetime | None = None


class ConversationMessageResponse(BaseModel):
    id: str
    session_id: str
    sender: Literal["farmer", "assistant"]
    message_text: str
    language: Literal["ta-IN", "en-IN"]
    created_at: datetime | None = None


class ConversationConsentUpdateRequest(BaseModel):
    consent_to_store: bool


class AdminConsentedConversationResponse(BaseModel):
    id: str
    anonymized_ref: str
    title: str
    consent_to_store: bool
    created_at: datetime | None = None
    messages: list[ConversationMessageResponse]
