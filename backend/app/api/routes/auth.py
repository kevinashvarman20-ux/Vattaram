from fastapi import APIRouter, Depends

from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.auth import AuthMeResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.get("/me", response_model=AuthMeResponse)
async def get_me(
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> AuthMeResponse:
    """Return authenticated user identity and server-authoritative DB role."""
    return AuthMeResponse(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        role=current_user.role,
        district_id=current_user.district_id,
        preferred_language=current_user.preferred_language,
        speech_language=current_user.speech_language,
    )
