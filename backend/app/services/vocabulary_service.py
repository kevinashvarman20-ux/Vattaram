from typing import Any

from app.core.errors import AppException
from app.core.security import AuthenticatedUser
from app.database.repositories.base import DatabaseRepository
from app.models.enums import UserRole, VerificationStatus
from app.utils.tamil_normalizer import normalize_tamil_text


class VocabularyService:
    """Service enforcing verified-only visibility for public and farmer callers."""

    def __init__(self, repo: DatabaseRepository) -> None:
        self._repo = repo

    @staticmethod
    def _is_reviewer(user: AuthenticatedUser | None) -> bool:
        return user is not None and user.role in (
            UserRole.EXPERT,
            UserRole.ADMIN,
        )

    def list_vocabulary(
        self,
        *,
        product_id: str | None = None,
        district_id: str | None = None,
        language: str | None = None,
        status: str | None = None,
        include_unverified: bool = False,
        user: AuthenticatedUser | None = None,
    ) -> list[dict[str, Any]]:
        allow_unverified = include_unverified and self._is_reviewer(user)
        return self._repo.list_regional_names(
            product_id=product_id,
            district_id=district_id,
            language=language,
            status=status,
            include_unverified=allow_unverified,
        )

    def search_vocabulary(
        self,
        *,
        query: str,
        district_id: str | None = None,
        include_unverified: bool = False,
        user: AuthenticatedUser | None = None,
    ) -> list[dict[str, Any]]:
        normalized = normalize_tamil_text(query)
        if not normalized:
            return []
        allow_unverified = include_unverified and self._is_reviewer(user)
        return self._repo.search_regional_names(
            normalized_query=normalized,
            district_id=district_id,
            include_unverified=allow_unverified,
        )

    def get_vocabulary_item(
        self, vocabulary_id: str, user: AuthenticatedUser | None = None
    ) -> dict[str, Any]:
        item = self._repo.get_regional_name(vocabulary_id)
        if not item:
            raise AppException(
                "Vocabulary entry not found.",
                status_code=404,
                code="VOCABULARY_NOT_FOUND",
            )
        if (
            item.get("verification_status") != VerificationStatus.VERIFIED.value
            and not self._is_reviewer(user)
        ):
            raise AppException(
                "Vocabulary entry not found.",
                status_code=404,
                code="VOCABULARY_NOT_FOUND",
            )
        return item

    def update_status(
        self,
        *,
        vocabulary_id: str,
        target_status: VerificationStatus,
        notes: str,
        reviewer: AuthenticatedUser,
    ) -> dict[str, Any]:
        if not self._is_reviewer(reviewer):
            raise AppException(
                "Expert or administrator role required.",
                status_code=403,
                code="FORBIDDEN",
            )
        item = self._repo.get_regional_name(vocabulary_id)
        if not item:
            raise AppException(
                "Vocabulary entry not found.",
                status_code=404,
                code="VOCABULARY_NOT_FOUND",
            )
        previous_status = item.get("verification_status", "pending")
        clean_notes = notes.strip()
        if (
            target_status
            in (VerificationStatus.REJECTED, VerificationStatus.CLARIFICATION_REQUIRED)
            and not clean_notes
        ):
            clean_notes = f"Reviewer marked status as {target_status.value}."

        # Never invent or alter district_id during status updates.
        updated = self._repo.update_regional_name(
            vocabulary_id,
            {
                "verification_status": target_status.value,
                "verified_by": reviewer.id,
                "verification_notes": clean_notes or item.get("verification_notes"),
                "is_seed_data": False,
            },
        )
        if not updated:
            raise AppException(
                "Vocabulary entry not found.",
                status_code=404,
                code="VOCABULARY_NOT_FOUND",
            )
        self._repo.create_verification_log(
            {
                "regional_name_id": vocabulary_id,
                "contribution_id": None,
                "reviewer_id": reviewer.id,
                "previous_status": previous_status,
                "new_status": target_status.value,
                "notes": clean_notes,
            }
        )
        self._repo.create_audit_log(
            {
                "user_id": reviewer.id,
                "action": f"regional_name.{target_status.value}",
                "entity_type": "regional_names",
                "entity_id": vocabulary_id,
                "details": {
                    "previous_status": previous_status,
                    "new_status": target_status.value,
                },
            }
        )
        return updated
