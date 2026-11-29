from typing import Any

from app.core.errors import AppException
from app.core.security import AuthenticatedUser
from app.database.repositories.base import DatabaseRepository
from app.models.enums import UserRole
from app.schemas.profile import ProfileUpdateRequest


def _mask_phone(phone: str | None) -> str:
    if not phone or not phone.strip():
        return "—"
    digits = "".join(ch for ch in phone if ch.isdigit())
    if len(digits) < 4:
        return "••••"
    return f"{digits[:2]}••••{digits[-2:]}"


class ProfileService:
    """Service managing user profile retrieval and safe self-updates."""

    def __init__(self, repo: DatabaseRepository) -> None:
        self._repo = repo

    def get_my_profile(self, user: AuthenticatedUser) -> dict[str, Any]:
        profile = self._repo.get_profile(user.id)
        if not profile:
            raise AppException(
                "Profile not found.", status_code=404, code="PROFILE_NOT_FOUND"
            )
        return profile

    def update_my_profile(
        self, user: AuthenticatedUser, payload: ProfileUpdateRequest
    ) -> dict[str, Any]:
        updates = payload.model_dump(exclude_unset=True)
        updates.pop("role", None)
        updated = self._repo.update_profile(user.id, updates)
        if not updated:
            raise AppException(
                "Profile not found.", status_code=404, code="PROFILE_NOT_FOUND"
            )
        return updated

    def list_farmer_summaries(self, actor: AuthenticatedUser) -> list[dict[str, Any]]:
        if actor.role != UserRole.ADMIN:
            raise AppException(
                "Administrator privileges required.",
                status_code=403,
                code="FORBIDDEN",
            )
        rows = self._repo.list_profiles(role=UserRole.FARMER.value)
        return [
            {
                "id": str(row["id"]),
                "full_name": row.get("full_name", "Farmer"),
                "phone_masked": _mask_phone(row.get("phone")),
                "district_id": row.get("district_id"),
                "preferred_language": row.get("preferred_language", "ta"),
                "is_active": bool(row.get("is_active", True)),
                "created_at": row.get("created_at"),
            }
            for row in rows
        ]
