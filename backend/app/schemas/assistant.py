from typing import Literal

from pydantic import BaseModel, Field

from app.models.enums import KnowledgeCategory, KnowledgeReviewStatus, VerificationStatus
from app.schemas.product import ProductResponse

MatchStatus = Literal["verified", "pending_verification", "ambiguous", "unknown"]
FarmerIntent = Literal[
    "crop_identification",
    "cultivation_guidance",
    "irrigation",
    "pest_or_disease",
    "weather_or_market",
    "general_agri_query",
]
AIProviderStatus = Literal["ok", "not_configured", "unavailable", "fallback_after_error"]


class MatchedExpressionDetail(BaseModel):
    id: str
    expression: str
    language: Literal["ta", "en"]
    expression_type: Literal["standard", "regional", "colloquial"]
    verification_status: VerificationStatus
    district_id: str | None = None
    is_seed_data: bool = False
    match_score: float = Field(..., ge=0.0, le=1.0)


class ProductIdentifyCandidate(BaseModel):
    product: ProductResponse
    matched_expressions: list[MatchedExpressionDetail]
    verified_alternatives: list[str]
    pending_alternatives: list[str]
    match_reason: str
    confidence: Literal["high", "medium", "low"]


class ProductIdentifyRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    district_id: str | None = None


class ProductIdentifyResponse(BaseModel):
    query: str
    normalized_query: str
    detected_language: Literal["ta", "en"]
    intent: FarmerIntent
    match_status: MatchStatus
    clarification_needed: bool
    clarification_prompt_ta: str | None = None
    clarification_prompt_en: str | None = None
    offer_contribution: bool = False
    candidates: list[ProductIdentifyCandidate]


class KnowledgeCitation(BaseModel):
    id: str
    title_en: str
    title_ta: str
    content_en: str
    content_ta: str
    category: KnowledgeCategory
    source_name: str
    source_url: str | None = None
    review_status: KnowledgeReviewStatus


class AssistantChatRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000)
    district_id: str | None = None
    response_language: Literal["ta", "en"] = "ta"
    session_id: str | None = None
    consent_to_store: bool = False


class AssistantChatResponse(BaseModel):
    query: str
    response_text: str
    response_language: Literal["ta", "en"]
    intent: FarmerIntent
    session_id: str | None = None
    messages_persisted: bool = False
    identification: ProductIdentifyResponse
    knowledge_sources: list[KnowledgeCitation]
    recommend_expert_referral: bool = False
    safety_note: str | None = None
    ai_provider_status: AIProviderStatus
    model_used: str | None = None
