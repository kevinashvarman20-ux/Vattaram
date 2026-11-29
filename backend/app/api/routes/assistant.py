from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_optional_current_user
from app.database.connection import get_repository
from app.database.repositories.base import DatabaseRepository
from app.schemas.assistant import (
    AssistantChatRequest,
    AssistantChatResponse,
    ProductIdentifyRequest,
    ProductIdentifyResponse,
)
from app.services.assistant_service import AssistantOrchestratorService
from app.services.product_matcher import ProductMatcherService

router = APIRouter(prefix="/assistant", tags=["AI Assistant"])


@router.post("/identify", response_model=ProductIdentifyResponse)
async def identify_product(
    payload: ProductIdentifyRequest,
    repo: DatabaseRepository = Depends(get_repository),
) -> ProductIdentifyResponse:
    """Identify agricultural product(s) from Tamil/colloquial or English expressions."""
    return ProductMatcherService(repo).identify(
        query=payload.query,
        district_id=payload.district_id,
    )


@router.post("/chat", response_model=AssistantChatResponse)
async def chat_with_assistant(
    payload: AssistantChatRequest,
    current_user: AuthenticatedUser | None = Depends(get_optional_current_user),
    repo: DatabaseRepository = Depends(get_repository),
    settings: Settings = Depends(get_settings),
) -> AssistantChatResponse:
    """Run bilingual Tamil/English agricultural assistant pipeline via OpenRouter with safe DB fallback."""
    return await AssistantOrchestratorService(repo, settings).handle_chat(
        payload=payload,
        user=current_user,
    )
