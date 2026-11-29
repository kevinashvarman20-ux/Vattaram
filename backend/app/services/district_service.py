from typing import Any

from app.database.repositories.base import DatabaseRepository


class DistrictService:
    """Service retrieving configured Tamil Nadu agricultural districts."""

    def __init__(self, repo: DatabaseRepository) -> None:
        self._repo = repo

    def list_districts(self, active_only: bool = True) -> list[dict[str, Any]]:
        return self._repo.list_districts(active_only=active_only)
