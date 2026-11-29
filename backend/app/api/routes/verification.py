from fastapi import APIRouter, Depends

from app.core.security import AuthenticatedUser, require_roles
from app.database.connection import get_repository
from app.database.repositories.base import DatabaseRepository
from app.models.enums import UserRole
from app.schemas.contribution import ContributionResponse
from app.schemas.verification import (
    VerificationDecisionRequest,
    VerificationLogResponse,
    VerificationResultResponse,
)
from app.services.verification_service import VerificationService

router = APIRouter(prefix="/verification", tags=["Verification"])


@router.get("/pending", response_model=list[ContributionResponse])
async def list_pending_contributions(
    _: AuthenticatedUser = Depends(
        require_roles(UserRole.EXPERT, UserRole.ADMIN)
    ),
    repo: DatabaseRepository = Depends(get_repository),
) -> list[dict]:
    return VerificationService(repo).list_pending()


@router.get("/history", response_model=list[VerificationLogResponse])
async def list_verification_history(
    _: AuthenticatedUser = Depends(
        require_roles(UserRole.EXPERT, UserRole.ADMIN)
    ),
    repo: DatabaseRepository = Depends(get_repository),
) -> list[dict]:
    """List past verification log decisions for Expert and Admin review history."""
    return VerificationService(repo).list_history()


@router.post(
    "/{contribution_id}/approve",
    response_model=VerificationResultResponse,
)
async def approve_contribution(
    contribution_id: str,
    payload: VerificationDecisionRequest = VerificationDecisionRequest(),
    current_user: AuthenticatedUser = Depends(
        require_roles(UserRole.EXPERT, UserRole.ADMIN)
    ),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    return VerificationService(repo).approve(
        contribution_id, payload.notes, current_user
    )


@router.post(
    "/{contribution_id}/reject",
    response_model=VerificationResultResponse,
)
async def reject_contribution(
    contribution_id: str,
    payload: VerificationDecisionRequest,
    current_user: AuthenticatedUser = Depends(
        require_roles(UserRole.EXPERT, UserRole.ADMIN)
    ),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    return VerificationService(repo).reject(
        contribution_id, payload.notes, current_user
    )


@router.post(
    "/{contribution_id}/request-clarification",
    response_model=VerificationResultResponse,
)
async def request_clarification(
    contribution_id: str,
    payload: VerificationDecisionRequest,
    current_user: AuthenticatedUser = Depends(
        require_roles(UserRole.EXPERT, UserRole.ADMIN)
    ),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    return VerificationService(repo).request_clarification(
        contribution_id, payload.notes, current_user
    )
