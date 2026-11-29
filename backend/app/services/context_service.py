from dataclasses import dataclass
from typing import Any

from app.core.security import AuthenticatedUser
from app.database.repositories.base import DatabaseRepository
from app.schemas.assistant import KnowledgeCitation, ProductIdentifyResponse


@dataclass(frozen=True)
class GroundedContext:
    """Privacy-safe context passed to the prompt builder (contains zero PII)."""

    farmer_query: str
    response_language: str
    district_name: str | None
    identification: ProductIdentifyResponse
    knowledge_citations: list[KnowledgeCitation]
    recommend_expert_referral: bool
    safety_note: str | None
    recent_turns: list[dict[str, str]]


class ContextService:
    """Assembles grounded context from Supabase vocabulary, knowledge, and consented sessions."""

    def __init__(self, repo: DatabaseRepository) -> None:
        self._repo = repo

    def build_context(
        self,
        *,
        query: str,
        response_language: str,
        district_id: str | None,
        identification: ProductIdentifyResponse,
        knowledge_citations: list[KnowledgeCitation],
        recommend_expert_referral: bool,
        safety_note: str | None,
        session_id: str | None = None,
        user: AuthenticatedUser | None = None,
    ) -> GroundedContext:
        district_name: str | None = None
        if district_id:
            dist = self._repo.get_district(district_id)
            if dist:
                district_name = (
                    f"{dist.get('name')} ({dist.get('name_ta')})"
                    if dist.get("name_ta")
                    else str(dist.get("name"))
                )

        recent_turns: list[dict[str, str]] = []
        if session_id and user is not None:
            session = self._repo.get_conversation_session(session_id)
            if (
                session
                and session.get("farmer_id") == user.id
                and session.get("consent_to_store") is True
            ):
                raw_msgs = self._repo.list_conversation_messages(session_id)
                recent_turns = [
                    {
                        "sender": str(msg.get("sender", "farmer")),
                        "text": str(msg.get("message_text", "")),
                    }
                    for msg in raw_msgs[-6:]
                ]

        return GroundedContext(
            farmer_query=query,
            response_language=response_language,
            district_name=district_name,
            identification=identification,
            knowledge_citations=knowledge_citations,
            recommend_expert_referral=recommend_expert_referral,
            safety_note=safety_note,
            recent_turns=recent_turns,
        )
