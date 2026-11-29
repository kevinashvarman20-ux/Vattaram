from fastapi import APIRouter, Depends, Query, status

from app.core.security import (
    AuthenticatedUser,
    get_optional_current_user,
    require_roles,
)
from app.database.connection import get_repository
from app.database.repositories.base import DatabaseRepository
from app.models.enums import UserRole
from app.schemas.knowledge import (
    KnowledgeCreateRequest,
    KnowledgeResponse,
    KnowledgeUpdateRequest,
)
from app.services.knowledge_service import KnowledgeService

router = APIRouter(prefix="/knowledge", tags=["Agricultural Knowledge"])


@router.get("", response_model=list[KnowledgeResponse])
async def list_knowledge(
    category: str | None = Query(default=None),
    q: str | None = Query(default=None, max_length=200),
    include_unpublished: bool = Query(default=False),
    current_user: AuthenticatedUser | None = Depends(get_optional_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> list[dict]:
    return KnowledgeService(repo).list_knowledge(
        category=category,
        query=q,
        include_unpublished=include_unpublished,
        user=current_user,
    )


@router.get("/{knowledge_id}", response_model=KnowledgeResponse)
async def get_knowledge_item(
    knowledge_id: str,
    current_user: AuthenticatedUser | None = Depends(get_optional_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    return KnowledgeService(repo).get_knowledge_item(
        knowledge_id, user=current_user
    )


@router.post(
    "",
    response_model=KnowledgeResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_knowledge_item(
    payload: KnowledgeCreateRequest,
    current_user: AuthenticatedUser = Depends(
        require_roles(UserRole.EXPERT, UserRole.ADMIN)
    ),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    """Create bilingual agricultural knowledge article (Expert/Admin only)."""
    return KnowledgeService(repo).create_knowledge(payload, current_user)


@router.put("/{knowledge_id}", response_model=KnowledgeResponse)
async def update_knowledge_item(
    knowledge_id: str,
    payload: KnowledgeUpdateRequest,
    current_user: AuthenticatedUser = Depends(
        require_roles(UserRole.EXPERT, UserRole.ADMIN)
    ),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    """Update agricultural knowledge article or transition review status (Expert/Admin only)."""
    return KnowledgeService(repo).update_knowledge(
        knowledge_id, payload, current_user
    )
