from datetime import datetime

from pydantic import BaseModel, Field

from app.models.enums import KnowledgeCategory, KnowledgeReviewStatus


class KnowledgeCreateRequest(BaseModel):
    title_en: str = Field(..., min_length=3, max_length=200)
    title_ta: str = Field(..., min_length=3, max_length=200)
    content_en: str = Field(..., min_length=10, max_length=5000)
    content_ta: str = Field(..., min_length=10, max_length=5000)
    category: KnowledgeCategory
    source_name: str = Field(..., min_length=2, max_length=160)
    source_url: str | None = Field(default=None, max_length=300)
    review_status: KnowledgeReviewStatus = KnowledgeReviewStatus.UNDER_REVIEW


class KnowledgeUpdateRequest(BaseModel):
    title_en: str | None = Field(default=None, min_length=3, max_length=200)
    title_ta: str | None = Field(default=None, min_length=3, max_length=200)
    content_en: str | None = Field(default=None, min_length=10, max_length=5000)
    content_ta: str | None = Field(default=None, min_length=10, max_length=5000)
    category: KnowledgeCategory | None = None
    source_name: str | None = Field(default=None, min_length=2, max_length=160)
    source_url: str | None = Field(default=None, max_length=300)
    review_status: KnowledgeReviewStatus | None = None


class KnowledgeResponse(BaseModel):
    id: str
    title_en: str
    title_ta: str
    content_en: str
    content_ta: str
    category: KnowledgeCategory
    source_name: str
    source_url: str | None = None
    review_status: KnowledgeReviewStatus
    published_at: datetime | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
