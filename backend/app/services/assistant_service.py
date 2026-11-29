from app.core.config import Settings
from app.core.security import AuthenticatedUser
from app.database.repositories.base import DatabaseRepository
from app.schemas.assistant import AssistantChatRequest, AssistantChatResponse
from app.services.ai_service import OpenRouterAIService
from app.services.context_service import ContextService
from app.services.conversation_service import ConversationService
from app.services.knowledge_service import KnowledgeService
from app.services.product_matcher import ProductMatcherService
from app.services.prompt_service import PromptService
from app.services.response_validator import ResponseValidator


class AssistantOrchestratorService:
    """Orchestrates Tamil vocabulary matching, knowledge retrieval, OpenRouter AI, and consented storage."""

    def __init__(
        self,
        repo: DatabaseRepository,
        settings: Settings,
        ai_service: OpenRouterAIService | None = None,
    ) -> None:
        self._repo = repo
        self._settings = settings
        self._matcher = ProductMatcherService(repo)
        self._knowledge = KnowledgeService(repo)
        self._context = ContextService(repo)
        self._conversations = ConversationService(repo)
        self._ai = ai_service or OpenRouterAIService(settings)

    async def handle_chat(
        self,
        payload: AssistantChatRequest,
        user: AuthenticatedUser | None = None,
    ) -> AssistantChatResponse:
        identification = self._matcher.identify(
            query=payload.query, district_id=payload.district_id
        )

        product_terms: list[str] = []
        for cand in identification.candidates[:2]:
            product_terms.extend(
                [cand.product.standard_name_en, cand.product.standard_name_ta]
            )
            product_terms.extend(cand.verified_alternatives)

        citations, recommend_referral, safety_note = (
            self._knowledge.retrieve_relevant(
                query=payload.query,
                intent=identification.intent,
                product_terms=product_terms,
            )
        )

        context = self._context.build_context(
            query=payload.query,
            response_language=payload.response_language,
            district_id=payload.district_id,
            identification=identification,
            knowledge_citations=citations,
            recommend_expert_referral=recommend_referral,
            safety_note=safety_note,
            session_id=payload.session_id,
            user=user,
        )

        messages = PromptService.build_messages(context)
        ai_result = await self._ai.generate_completion(messages)

        clean_ai_text = ResponseValidator.sanitize_ai_text(ai_result.text)
        if clean_ai_text is not None:
            final_text = clean_ai_text
            provider_status = ai_result.provider_status
        else:
            provider_status = ai_result.provider_status
            final_text = ResponseValidator.build_fallback_response(
                response_language=payload.response_language,
                identification=identification,
                knowledge_citations=citations,
                recommend_expert_referral=recommend_referral,
                safety_note=safety_note,
                provider_status=provider_status,
            )

        saved_session_id, persisted = (
            self._conversations.persist_turn_if_consented(
                user=user,
                session_id=payload.session_id,
                consent_to_store=payload.consent_to_store,
                farmer_query=payload.query,
                assistant_reply=final_text,
                language_locale=(
                    "ta-IN" if payload.response_language == "ta" else "en-IN"
                ),
            )
        )

        return AssistantChatResponse(
            query=payload.query,
            response_text=final_text,
            response_language=payload.response_language,
            intent=identification.intent,
            session_id=saved_session_id,
            messages_persisted=persisted,
            identification=identification,
            knowledge_sources=citations,
            recommend_expert_referral=recommend_referral,
            safety_note=safety_note,
            ai_provider_status=provider_status,
            model_used=ai_result.model_used,
        )
