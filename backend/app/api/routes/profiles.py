from fastapi import APIRouter, Depends

from app.core.security import AuthenticatedUser, get_current_user, require_roles
from app.database.connection import get_repository
from app.database.repositories.base import DatabaseRepository
from app.models.enums import UserRole
from app.schemas.profile import (
    AdminFarmerSummaryResponse,
    ProfileResponse,
    ProfileUpdateRequest,
)
from app.services.profile_service import ProfileService

router = APIRouter(prefix="/profiles", tags=["Profiles"])


@router.get("/me", response_model=ProfileResponse)
async def get_my_profile(
    current_user: AuthenticatedUser = Depends(get_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    return ProfileService(repo).get_my_profile(current_user)


@router.put("/me", response_model=ProfileResponse)
async def update_my_profile(
    payload: ProfileUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    return ProfileService(repo).update_my_profile(current_user, payload)


@router.get("/farmers", response_model=list[AdminFarmerSummaryResponse])
async def list_farmer_profiles(
    current_user: AuthenticatedUser = Depends(require_roles(UserRole.ADMIN)),
    repo: DatabaseRepository = Depends(get_repository),
) -> list[dict]:
    """List registered farmer profile summaries with masked phone numbers (Admin only)."""
    return ProfileService(repo).list_farmer_summaries(current_user)
