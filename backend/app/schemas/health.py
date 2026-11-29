from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class IntegrationStatus(BaseModel):
    """Configuration readiness flags without exposing secrets or fabricating live connections."""

    supabase_configured: bool = Field(
        ...,
        description="Whether Supabase URL and anon key environment variables are present.",
    )
    openrouter_configured: bool = Field(
        ...,
        description="Whether an OpenRouter API key environment variable is present.",
    )
    database_status: Literal["not_initialized", "configured_not_verified"] = Field(
        ...,
        description="Honest database readiness state for the current implementation phase.",
    )
    note: str = Field(..., description="Context on current backend integration state.")


class HealthResponse(BaseModel):
    """Health check response schema for GET /api/v1/health."""

    status: Literal["ok"] = "ok"
    service: str
    version: str
    environment: str
    timestamp: datetime
    integrations: IntegrationStatus
