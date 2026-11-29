from fastapi import APIRouter, Depends, status

from app.core.security import AuthenticatedUser, get_current_user, require_roles
from app.database.connection import get_repository
from app.database.repositories.base import DatabaseRepository
from app.models.enums import UserRole
from app.schemas.conversation import (
    AdminConsentedConversationResponse,
    ConversationConsentUpdateRequest,
    ConversationMessageResponse,
    ConversationSessionCreateRequest,
    ConversationSessionResponse,
)
from app.services.conversation_service import ConversationService

router = APIRouter(prefix="/conversations", tags=["Conversation History"])


@router.post(
    "",
    response_model=ConversationSessionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_conversation_session(
    payload: ConversationSessionCreateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    """Create a conversation session with explicit farmer storage consent flag."""
    return ConversationService(repo).create_session(
        user=current_user,
        title=payload.title,
        consent_to_store=payload.consent_to_store,
    )


@router.get("", response_model=list[ConversationSessionResponse])
async def list_my_consented_conversations(
    current_user: AuthenticatedUser = Depends(get_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> list[dict]:
    """List only authenticated farmer sessions where consent_to_store is True."""
    return ConversationService(repo).list_my_consented_sessions(current_user)


@router.get(
    "/consented",
    response_model=list[AdminConsentedConversationResponse],
)
async def list_admin_consented_conversations(
    current_user: AuthenticatedUser = Depends(require_roles(UserRole.ADMIN)),
    repo: DatabaseRepository = Depends(get_repository),
) -> list[dict]:
    """Admin-only anonymized view of conversation sessions where consent_to_store is True."""
    return ConversationService(repo).list_admin_consented_conversations(current_user)


@router.get(
    "/{session_id}/messages",
    response_model=list[ConversationMessageResponse],
)
async def get_conversation_messages(
    session_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> list[dict]:
    """Read messages in an owned session only when consent_to_store is True."""
    return ConversationService(repo).get_session_messages(
        session_id=session_id,
        user=current_user,
    )


@router.patch(
    "/{session_id}/consent",
    response_model=ConversationSessionResponse,
)
async def update_conversation_consent(
    session_id: str,
    payload: ConversationConsentUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    """Update explicit conversation storage consent for an owned session."""
    return ConversationService(repo).update_consent(
        session_id=session_id,
        user=current_user,
        consent_to_store=payload.consent_to_store,
    )
