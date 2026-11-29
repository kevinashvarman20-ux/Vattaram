from fastapi import APIRouter, Depends, status

from app.core.security import AuthenticatedUser, get_current_user
from app.database.connection import get_repository
from app.database.repositories.base import DatabaseRepository
from app.schemas.contribution import (
    ContributionCreateRequest,
    ContributionResponse,
)
from app.services.contribution_service import ContributionService

router = APIRouter(prefix="/contributions", tags=["Contributions"])


@router.post(
    "",
    response_model=ContributionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def submit_contribution(
    payload: ContributionCreateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    return ContributionService(repo).submit_contribution(payload, current_user)


@router.get("/me", response_model=list[ContributionResponse])
async def list_my_contributions(
    current_user: AuthenticatedUser = Depends(get_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> list[dict]:
    return ContributionService(repo).list_my_contributions(current_user)
