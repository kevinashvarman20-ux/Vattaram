from typing import Any

from app.core.errors import AppException
from app.core.security import AuthenticatedUser
from app.database.repositories.base import DatabaseRepository
from app.models.enums import VerificationStatus
from app.schemas.contribution import ContributionCreateRequest
from app.utils.tamil_normalizer import normalize_tamil_text


class ContributionService:
    """Service for farmer regional vocabulary submissions and private history."""

    def __init__(self, repo: DatabaseRepository) -> None:
        self._repo = repo

    def submit_contribution(
        self, payload: ContributionCreateRequest, user: AuthenticatedUser
    ) -> dict[str, Any]:
        product = self._repo.get_product(payload.product_id)
        if not product:
            raise AppException(
                "Referenced product does not exist.",
                status_code=404,
                code="PRODUCT_NOT_FOUND",
            )

        normalized = normalize_tamil_text(payload.expression)
        if not normalized:
            raise AppException(
                "Expression must contain valid text characters.",
                status_code=422,
                code="INVALID_EXPRESSION",
            )

        record = self._repo.create_contribution(
            {
                "farmer_id": user.id,
                "expression": payload.expression.strip(),
                "normalized_expression": normalized,
                "product_id": payload.product_id,
                "district_id": payload.district_id,
                "language": payload.language,
                "description": payload.description.strip(),
                "status": VerificationStatus.PENDING.value,
                "reviewer_id": None,
                "reviewer_notes": None,
            }
        )
        return record

    def list_my_contributions(
        self, user: AuthenticatedUser
    ) -> list[dict[str, Any]]:
        return self._repo.list_contributions_by_farmer(user.id)
