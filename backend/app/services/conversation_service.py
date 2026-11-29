from typing import Any

from app.core.errors import AppException
from app.core.security import AuthenticatedUser
from app.database.repositories.base import DatabaseRepository


class ConversationService:
    """Manages farmer conversation sessions while enforcing explicit storage consent."""

    def __init__(self, repo: DatabaseRepository) -> None:
        self._repo = repo

    def create_session(
        self, *, user: AuthenticatedUser, title: str, consent_to_store: bool
    ) -> dict[str, Any]:
        return self._repo.create_conversation_session(
            {
                "farmer_id": user.id,
                "title": title.strip() or "Agricultural Query",
                "consent_to_store": consent_to_store,
            }
        )

    def list_my_consented_sessions(
        self, user: AuthenticatedUser
    ) -> list[dict[str, Any]]:
        return self._repo.list_conversation_sessions(
            farmer_id=user.id, consented_only=True
        )

    def get_session_messages(
        self, *, session_id: str, user: AuthenticatedUser
    ) -> list[dict[str, Any]]:
        session = self._repo.get_conversation_session(session_id)
        if not session or session.get("farmer_id") != user.id:
            raise AppException(
                "Conversation session not found.",
                status_code=404,
                code="SESSION_NOT_FOUND",
            )
        if not session.get("consent_to_store"):
            raise AppException(
                "Conversation messages cannot be accessed without storage consent.",
                status_code=403,
                code="CONSENT_REQUIRED",
            )
        return self._repo.list_conversation_messages(session_id)

    def update_consent(
        self, *, session_id: str, user: AuthenticatedUser, consent_to_store: bool
    ) -> dict[str, Any]:
        session = self._repo.get_conversation_session(session_id)
        if not session or session.get("farmer_id") != user.id:
            raise AppException(
                "Conversation session not found.",
                status_code=404,
                code="SESSION_NOT_FOUND",
            )
        updated = self._repo.update_conversation_consent(
            session_id, consent_to_store
        )
        if not updated:
            raise AppException(
                "Conversation session not found.",
                status_code=404,
                code="SESSION_NOT_FOUND",
            )
        return updated

    def persist_turn_if_consented(
        self,
        *,
        user: AuthenticatedUser | None,
        session_id: str | None,
        consent_to_store: bool,
        farmer_query: str,
        assistant_reply: str,
        language_locale: str,
    ) -> tuple[str | None, bool]:
        """
        Persist text conversation turns ONLY when authenticated AND consent_to_store=True.
        Never stores raw voice audio.
        """
        if user is None or not consent_to_store:
            return None, False

        active_session_id = session_id
        if active_session_id:
            existing = self._repo.get_conversation_session(active_session_id)
            if not existing or existing.get("farmer_id") != user.id:
                raise AppException(
                    "Conversation session not found.",
                    status_code=404,
                    code="SESSION_NOT_FOUND",
                )
            if not existing.get("consent_to_store"):
                raise AppException(
                    "Conversation messages cannot be stored without explicit farmer consent.",
                    status_code=403,
                    code="CONSENT_REQUIRED",
                )
        else:
            created = self.create_session(
                user=user,
                title=farmer_query[:80],
                consent_to_store=True,
            )
            active_session_id = str(created["id"])

        lang_tag = "ta-IN" if language_locale.startswith("ta") else "en-IN"
        self._repo.add_conversation_message(
            {
                "session_id": active_session_id,
                "sender": "farmer",
                "message_text": farmer_query,
                "language": lang_tag,
            }
        )
        self._repo.add_conversation_message(
            {
                "session_id": active_session_id,
                "sender": "assistant",
                "message_text": assistant_reply,
                "language": lang_tag,
            }
        )
        return active_session_id, True

    def list_admin_consented_conversations(
        self, actor: AuthenticatedUser, limit: int = 50
    ) -> list[dict[str, Any]]:
        from app.models.enums import UserRole

        if actor.role != UserRole.ADMIN:
            raise AppException(
                "Administrator privileges required.",
                status_code=403,
                code="FORBIDDEN",
            )
        sessions = self._repo.list_consented_conversations(limit=limit)
        results: list[dict[str, Any]] = []
        for sess in sessions:
            if not sess.get("consent_to_store"):
                continue
            messages = self._repo.list_conversation_messages(str(sess["id"]))
            results.append(
                {
                    "id": str(sess["id"]),
                    "anonymized_ref": f"FARM-{str(sess.get('farmer_id', 'ANON'))[:6].upper()}",
                    "title": sess.get("title", "Agricultural Query"),
                    "consent_to_store": True,
                    "created_at": sess.get("created_at"),
                    "messages": messages,
                }
            )
        return results
