from fastapi import APIRouter, Depends, Query

from app.core.security import (
    AuthenticatedUser,
    get_optional_current_user,
    require_roles,
)
from app.database.connection import get_repository
from app.database.repositories.base import DatabaseRepository
from app.models.enums import UserRole
from app.schemas.vocabulary import RegionalNameResponse, VocabularyStatusUpdateRequest
from app.services.vocabulary_service import VocabularyService

router = APIRouter(prefix="/vocabulary", tags=["Regional Vocabulary"])


@router.get("", response_model=list[RegionalNameResponse])
async def list_vocabulary(
    product_id: str | None = Query(default=None),
    district_id: str | None = Query(default=None),
    language: str | None = Query(default=None),
    status: str | None = Query(default=None),
    include_unverified: bool = Query(default=False),
    current_user: AuthenticatedUser | None = Depends(get_optional_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> list[dict]:
    return VocabularyService(repo).list_vocabulary(
        product_id=product_id,
        district_id=district_id,
        language=language,
        status=status,
        include_unverified=include_unverified,
        user=current_user,
    )


@router.get("/search", response_model=list[RegionalNameResponse])
async def search_vocabulary(
    q: str = Query(..., min_length=1, max_length=160),
    district_id: str | None = Query(default=None),
    include_unverified: bool = Query(default=False),
    current_user: AuthenticatedUser | None = Depends(get_optional_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> list[dict]:
    return VocabularyService(repo).search_vocabulary(
        query=q,
        district_id=district_id,
        include_unverified=include_unverified,
        user=current_user,
    )


@router.get("/{vocabulary_id}", response_model=RegionalNameResponse)
async def get_vocabulary_item(
    vocabulary_id: str,
    current_user: AuthenticatedUser | None = Depends(get_optional_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    return VocabularyService(repo).get_vocabulary_item(
        vocabulary_id, user=current_user
    )


@router.patch("/{vocabulary_id}/status", response_model=RegionalNameResponse)
async def update_vocabulary_status(
    vocabulary_id: str,
    payload: VocabularyStatusUpdateRequest,
    current_user: AuthenticatedUser = Depends(
        require_roles(UserRole.EXPERT, UserRole.ADMIN)
    ),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    """Update regional vocabulary verification status without inventing district links (Expert/Admin only)."""
    return VocabularyService(repo).update_status(
        vocabulary_id=vocabulary_id,
        target_status=payload.status,
        notes=payload.notes,
        reviewer=current_user,
    )
