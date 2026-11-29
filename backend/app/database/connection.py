from functools import lru_cache

from fastapi import Depends
from supabase import Client, ClientOptions, create_client

from app.core.config import Settings, get_settings
from app.core.errors import AppException
from app.database.repositories.base import DatabaseRepository
from app.database.repositories.supabase_repo import SupabaseRepository


@lru_cache(maxsize=4)
def _cached_supabase_client(url: str, key: str) -> Client:
    return create_client(
        url,
        key,
        options=ClientOptions(postgrest_client_timeout=20),
    )


def get_supabase_anon_client(
    settings: Settings = Depends(get_settings),
) -> Client:
    """Create or reuse a Supabase anon client for auth verification."""
    if not settings.supabase_configured:
        raise AppException(
            "Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY.",
            status_code=503,
            code="SUPABASE_NOT_CONFIGURED",
        )
    return _cached_supabase_client(
        settings.SUPABASE_URL.strip(), settings.SUPABASE_ANON_KEY.strip()
    )


def get_supabase_service_client(
    settings: Settings = Depends(get_settings),
) -> Client:
    """
    Create or reuse a server-side Supabase client using the service role key.
    Strictly kept on the backend; never expose service role credentials to browsers.
    """
    if not settings.supabase_admin_configured:
        raise AppException(
            "Supabase backend database credentials are not configured.",
            status_code=503,
            code="DATABASE_NOT_CONFIGURED",
        )
    return _cached_supabase_client(
        settings.SUPABASE_URL.strip(),
        settings.SUPABASE_SERVICE_ROLE_KEY.strip(),
    )


def get_repository(
    settings: Settings = Depends(get_settings),
) -> DatabaseRepository:
    """FastAPI dependency returning the active database repository."""
    client = get_supabase_service_client(settings)
    return SupabaseRepository(client)
