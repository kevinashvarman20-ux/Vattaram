from fastapi import APIRouter, Depends, status

from app.core.security import AuthenticatedUser, get_current_user, require_roles
from app.database.connection import get_repository
from app.database.repositories.base import DatabaseRepository
from app.models.enums import UserRole
from app.schemas.referral import (
    ReferralCreateRequest,
    ReferralRespondRequest,
    ReferralResponse,
)
from app.services.referral_service import ReferralService

router = APIRouter(prefix="/referrals", tags=["Expert Referrals"])


@router.post(
    "",
    response_model=ReferralResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_referral(
    payload: ReferralCreateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    return ReferralService(repo).create_referral(payload, current_user)


@router.get("/me", response_model=list[ReferralResponse])
async def list_my_referrals(
    current_user: AuthenticatedUser = Depends(get_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> list[dict]:
    return ReferralService(repo).list_my_referrals(current_user)


@router.get("", response_model=list[ReferralResponse])
async def list_all_referrals(
    current_user: AuthenticatedUser = Depends(
        require_roles(UserRole.EXPERT, UserRole.ADMIN)
    ),
    repo: DatabaseRepository = Depends(get_repository),
) -> list[dict]:
    """List farmer referrals for Agricultural Experts and Administrators."""
    return ReferralService(repo).list_all_referrals(current_user)


@router.post("/{referral_id}/respond", response_model=ReferralResponse)
async def respond_to_referral(
    referral_id: str,
    payload: ReferralRespondRequest,
    current_user: AuthenticatedUser = Depends(
        require_roles(UserRole.EXPERT, UserRole.ADMIN)
    ),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    """Record Expert or Administrator advice on a farmer referral."""
    return ReferralService(repo).respond_referral(
        referral_id=referral_id,
        expert_response=payload.expert_response,
        reviewer=current_user,
    )
