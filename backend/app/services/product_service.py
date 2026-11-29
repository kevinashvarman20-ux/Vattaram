from typing import Any

from app.core.errors import AppException
from app.core.security import AuthenticatedUser
from app.database.repositories.base import DatabaseRepository
from app.models.enums import UserRole
from app.schemas.product import ProductCreateRequest, ProductUpdateRequest


class ProductService:
    """Service managing standardized agricultural products."""

    def __init__(self, repo: DatabaseRepository) -> None:
        self._repo = repo

    def list_products(
        self,
        *,
        category: str | None = None,
        include_inactive: bool = False,
        user: AuthenticatedUser | None = None,
    ) -> list[dict[str, Any]]:
        allow_inactive = include_inactive and (
            user is not None and user.role in (UserRole.ADMIN, UserRole.EXPERT)
        )
        return self._repo.list_products(
            active_only=not allow_inactive, category=category
        )

    def get_product(self, product_id: str) -> dict[str, Any]:
        product = self._repo.get_product(product_id)
        if not product:
            raise AppException(
                "Product not found.", status_code=404, code="PRODUCT_NOT_FOUND"
            )
        return product

    def create_product(
        self, payload: ProductCreateRequest, actor: AuthenticatedUser
    ) -> dict[str, Any]:
        created = self._repo.create_product(payload.model_dump())
        self._repo.create_audit_log(
            {
                "user_id": actor.id,
                "action": "product.created",
                "entity_type": "products",
                "entity_id": created["id"],
                "details": {"standard_name_en": created["standard_name_en"]},
            }
        )
        return created

    def update_product(
        self,
        product_id: str,
        payload: ProductUpdateRequest,
        actor: AuthenticatedUser,
    ) -> dict[str, Any]:
        fields = payload.model_dump(exclude_unset=True)
        updated = self._repo.update_product(product_id, fields)
        if not updated:
            raise AppException(
                "Product not found.", status_code=404, code="PRODUCT_NOT_FOUND"
            )
        self._repo.create_audit_log(
            {
                "user_id": actor.id,
                "action": "product.updated",
                "entity_type": "products",
                "entity_id": product_id,
                "details": {"fields": list(fields.keys())},
            }
        )
        return updated
