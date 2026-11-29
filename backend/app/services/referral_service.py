from datetime import datetime, timezone
from typing import Any

from app.core.errors import AppException
from app.core.security import AuthenticatedUser
from app.database.repositories.base import DatabaseRepository
from app.models.enums import ReferralStatus, UserRole
from app.schemas.referral import ReferralCreateRequest


class ReferralService:
    """Service managing farmer query escalations to agricultural experts."""

    def __init__(self, repo: DatabaseRepository) -> None:
        self._repo = repo

    def create_referral(
        self, payload: ReferralCreateRequest, user: AuthenticatedUser
    ) -> dict[str, Any]:
        return self._repo.create_referral(
            {
                "farmer_id": user.id,
                "expert_id": None,
                "query": payload.query.strip(),
                "category": payload.category.value,
                "district_id": payload.district_id,
                "priority": payload.priority.value,
                "status": ReferralStatus.OPEN.value,
                "expert_response": None,
            }
        )

    def list_my_referrals(
        self, user: AuthenticatedUser
    ) -> list[dict[str, Any]]:
        return self._repo.list_referrals_by_farmer(user.id)

    def list_all_referrals(self, user: AuthenticatedUser) -> list[dict[str, Any]]:
        if user.role not in (UserRole.EXPERT, UserRole.ADMIN):
            raise AppException(
                "Expert or administrator role required.",
                status_code=403,
                code="FORBIDDEN",
            )
        return self._repo.list_all_referrals()

    def respond_referral(
        self,
        *,
        referral_id: str,
        expert_response: str,
        reviewer: AuthenticatedUser,
    ) -> dict[str, Any]:
        if reviewer.role not in (UserRole.EXPERT, UserRole.ADMIN):
            raise AppException(
                "Expert or administrator role required.",
                status_code=403,
                code="FORBIDDEN",
            )
        referral = self._repo.get_referral(referral_id)
        if not referral:
            raise AppException(
                "Referral not found.",
                status_code=404,
                code="REFERRAL_NOT_FOUND",
            )
        clean_reply = expert_response.strip()
        if len(clean_reply) < 5:
            raise AppException(
                "Expert response must be at least 5 characters.",
                status_code=422,
                code="RESPONSE_TOO_SHORT",
            )
        updated = self._repo.update_referral(
            referral_id,
            {
                "expert_id": reviewer.id,
                "expert_response": clean_reply,
                "status": ReferralStatus.ANSWERED.value,
                "resolved_at": datetime.now(timezone.utc).isoformat(),
            },
        )
        if not updated:
            raise AppException(
                "Referral not found.",
                status_code=404,
                code="REFERRAL_NOT_FOUND",
            )
        self._repo.create_audit_log(
            {
                "user_id": reviewer.id,
                "action": "referral.answered",
                "entity_type": "expert_referrals",
                "entity_id": referral_id,
                "details": {"status": ReferralStatus.ANSWERED.value},
            }
        )
        return updated
