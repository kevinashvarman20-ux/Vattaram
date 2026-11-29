from fastapi import APIRouter, Depends, Query

from app.database.connection import get_repository
from app.database.repositories.base import DatabaseRepository
from app.schemas.district import DistrictResponse
from app.services.district_service import DistrictService

router = APIRouter(prefix="/districts", tags=["Districts"])


@router.get("", response_model=list[DistrictResponse])
async def list_districts(
    active_only: bool = Query(default=True),
    repo: DatabaseRepository = Depends(get_repository),
) -> list[dict]:
    return DistrictService(repo).list_districts(active_only=active_only)
