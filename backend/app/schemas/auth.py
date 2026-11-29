from pydantic import BaseModel

from app.models.enums import UserRole


class AuthMeResponse(BaseModel):
    """Authenticated user identity resolved server-side from token + profiles table."""

    id: str
    email: str | None = None
    full_name: str
    role: UserRole
    district_id: str | None = None
    preferred_language: str
    speech_language: str
