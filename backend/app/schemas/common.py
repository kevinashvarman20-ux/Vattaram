from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class ErrorDetail(BaseModel):
    """Structured error body returned by all API error responses."""

    code: str = Field(..., description="Machine-readable error identifier.")
    message: str = Field(..., description="Human-readable error summary.")
    details: Any = Field(default=None, description="Optional validation or diagnostic details.")
    request_id: str = Field(..., description="Trace identifier for this request.")
    timestamp: datetime = Field(..., description="UTC timestamp when the error occurred.")


class ErrorResponse(BaseModel):
    """Standard error envelope returned on non-2xx responses."""

    success: bool = False
    error: ErrorDetail
