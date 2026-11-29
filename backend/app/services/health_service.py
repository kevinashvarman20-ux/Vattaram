from datetime import datetime, timezone

from app.core.config import Settings
from app.schemas.health import HealthResponse, IntegrationStatus


def get_health_status(settings: Settings) -> HealthResponse:
    """Build an accurate health report from runtime configuration without faking DB checks."""
    supabase_configured = settings.supabase_configured
    database_status = (
        "configured_not_verified" if supabase_configured else "not_initialized"
    )
    note = (
        "Supabase credentials are present; database connectivity is wired in Phase 3."
        if supabase_configured
        else "Phase 1 foundation active; external database and AI credentials are not required."
    )

    return HealthResponse(
        status="ok",
        service=settings.APP_NAME,
        version=settings.APP_VERSION,
        environment=settings.APP_ENV,
        timestamp=datetime.now(timezone.utc),
        integrations=IntegrationStatus(
            supabase_configured=supabase_configured,
            openrouter_configured=settings.openrouter_configured,
            database_status=database_status,
            note=note,
        ),
    )
