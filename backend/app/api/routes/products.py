from fastapi import APIRouter, Depends, Query, status

from app.core.security import (
    AuthenticatedUser,
    get_optional_current_user,
    require_roles,
)
from app.database.connection import get_repository
from app.database.repositories.base import DatabaseRepository
from app.models.enums import UserRole
from app.schemas.product import (
    ProductCreateRequest,
    ProductResponse,
    ProductUpdateRequest,
)
from app.schemas.vocabulary import RegionalNameResponse
from app.services.product_service import ProductService
from app.services.vocabulary_service import VocabularyService

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("", response_model=list[ProductResponse])
async def list_products(
    category: str | None = Query(default=None),
    include_inactive: bool = Query(default=False),
    current_user: AuthenticatedUser | None = Depends(get_optional_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> list[dict]:
    return ProductService(repo).list_products(
        category=category,
        include_inactive=include_inactive,
        user=current_user,
    )


@router.get("/{product_id}", response_model=ProductResponse)
async def get_product(
    product_id: str,
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    return ProductService(repo).get_product(product_id)


@router.get("/{product_id}/names", response_model=list[RegionalNameResponse])
async def list_product_regional_names(
    product_id: str,
    district_id: str | None = Query(default=None),
    include_unverified: bool = Query(default=False),
    current_user: AuthenticatedUser | None = Depends(get_optional_current_user),
    repo: DatabaseRepository = Depends(get_repository),
) -> list[dict]:
    """List verified (or staff-visible unverified) regional names for a specific product."""
    ProductService(repo).get_product(product_id)
    return VocabularyService(repo).list_vocabulary(
        product_id=product_id,
        district_id=district_id,
        include_unverified=include_unverified,
        user=current_user,
    )


@router.post(
    "",
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_product(
    payload: ProductCreateRequest,
    current_user: AuthenticatedUser = Depends(require_roles(UserRole.ADMIN)),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    return ProductService(repo).create_product(payload, current_user)


@router.put("/{product_id}", response_model=ProductResponse)
async def update_product(
    product_id: str,
    payload: ProductUpdateRequest,
    current_user: AuthenticatedUser = Depends(require_roles(UserRole.ADMIN)),
    repo: DatabaseRepository = Depends(get_repository),
) -> dict:
    return ProductService(repo).update_product(product_id, payload, current_user)
