from datetime import datetime, timezone
from typing import Any

from app.core.errors import AppException
from app.core.security import AuthenticatedUser
from app.database.repositories.base import DatabaseRepository
from app.models.enums import VerificationStatus
from app.utils.tamil_normalizer import normalize_tamil_text


class VerificationService:
    """Service governing expert and administrator verification workflows."""

    def __init__(self, repo: DatabaseRepository) -> None:
        self._repo = repo

    def list_pending(self) -> list[dict[str, Any]]:
        return self._repo.list_pending_contributions()

    def list_history(self, limit: int = 100) -> list[dict[str, Any]]:
        logs = self._repo.list_verification_logs(limit=limit)
        enriched: list[dict[str, Any]] = []
        for entry in logs:
            item = dict(entry)
            if not item.get("expression"):
                if item.get("regional_name_id"):
                    rn = self._repo.get_regional_name(str(item["regional_name_id"]))
                    if rn:
                        item["expression"] = rn.get("expression")
                        item["product_id"] = rn.get("product_id")
                elif item.get("contribution_id"):
                    contrib = self._repo.get_contribution(str(item["contribution_id"]))
                    if contrib:
                        item["expression"] = contrib.get("expression")
                        item["product_id"] = contrib.get("product_id")
            enriched.append(item)
        return enriched

    def _review(
        self,
        *,
        contribution_id: str,
        target_status: VerificationStatus,
        notes: str,
        reviewer: AuthenticatedUser,
    ) -> dict[str, Any]:
        contribution = self._repo.get_contribution(contribution_id)
        if not contribution:
            raise AppException(
                "Contribution not found.",
                status_code=404,
                code="CONTRIBUTION_NOT_FOUND",
            )

        if contribution["farmer_id"] == reviewer.id:
            raise AppException(
                "Users cannot approve or review their own vocabulary submissions.",
                status_code=403,
                code="SELF_REVIEW_FORBIDDEN",
            )

        previous_status = contribution["status"]
        reviewed_at = datetime.now(timezone.utc).isoformat()
        clean_notes = notes.strip()

        self._repo.update_contribution(
            contribution_id,
            {
                "status": target_status.value,
                "reviewer_id": reviewer.id,
                "reviewer_notes": clean_notes,
                "reviewed_at": reviewed_at,
            },
        )

        regional_name_id: str | None = None
        if target_status == VerificationStatus.VERIFIED:
            normalized = contribution.get(
                "normalized_expression"
            ) or normalize_tamil_text(contribution["expression"])
            regional = self._repo.upsert_verified_regional_name(
                {
                    "product_id": contribution["product_id"],
                    "district_id": contribution.get("district_id"),
                    "expression": contribution["expression"],
                    "normalized_expression": normalized,
                    "language": contribution.get("language", "ta"),
                    "expression_type": "regional",
                    "verification_status": VerificationStatus.VERIFIED.value,
                    "source": "farmer_contribution",
                    "is_seed_data": False,
                    "created_by": contribution["farmer_id"],
                    "verified_by": reviewer.id,
                    "verification_notes": clean_notes,
                }
            )
            regional_name_id = str(regional["id"])

        self._repo.create_verification_log(
            {
                "regional_name_id": regional_name_id,
                "contribution_id": contribution_id,
                "reviewer_id": reviewer.id,
                "previous_status": previous_status,
                "new_status": target_status.value,
                "notes": clean_notes,
            }
        )

        self._repo.create_audit_log(
            {
                "user_id": reviewer.id,
                "action": f"contribution.{target_status.value}",
                "entity_type": "vocabulary_contributions",
                "entity_id": contribution_id,
                "details": {
                    "previous_status": previous_status,
                    "new_status": target_status.value,
                    "regional_name_id": regional_name_id,
                },
            }
        )

        return {
            "contribution_id": contribution_id,
            "previous_status": previous_status,
            "new_status": target_status.value,
            "reviewer_id": reviewer.id,
            "notes": clean_notes,
            "regional_name_id": regional_name_id,
        }

    def approve(
        self, contribution_id: str, notes: str, reviewer: AuthenticatedUser
    ) -> dict[str, Any]:
        return self._review(
            contribution_id=contribution_id,
            target_status=VerificationStatus.VERIFIED,
            notes=notes,
            reviewer=reviewer,
        )

    def reject(
        self, contribution_id: str, notes: str, reviewer: AuthenticatedUser
    ) -> dict[str, Any]:
        if not notes.strip():
            raise AppException(
                "Rejection notes are required.",
                status_code=422,
                code="NOTES_REQUIRED",
            )
        return self._review(
            contribution_id=contribution_id,
            target_status=VerificationStatus.REJECTED,
            notes=notes,
            reviewer=reviewer,
        )

    def request_clarification(
        self, contribution_id: str, notes: str, reviewer: AuthenticatedUser
    ) -> dict[str, Any]:
        if not notes.strip():
            raise AppException(
                "Clarification prompt notes are required.",
                status_code=422,
                code="NOTES_REQUIRED",
            )
        return self._review(
            contribution_id=contribution_id,
            target_status=VerificationStatus.CLARIFICATION_REQUIRED,
            notes=notes,
            reviewer=reviewer,
        )
