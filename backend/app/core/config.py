from functools import lru_cache
import json
from pathlib import Path
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
PROJECT_ROOT = BACKEND_DIR.parent


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env files."""

    model_config = SettingsConfigDict(
        env_file=(
            str(PROJECT_ROOT / ".env"),
            str(BACKEND_DIR / ".env"),
        ),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    APP_NAME: str = "VATTARAM AgriVoice API"
    APP_ENV: str = "development"
    APP_VERSION: str = "0.1.0"
    API_V1_PREFIX: str = "/api/v1"
    LOG_LEVEL: str = "INFO"

    CORS_ORIGINS: str = Field(
        default="http://localhost:5173,http://127.0.0.1:5173"
    )

    # Supabase configuration (populated in Phase 3+; optional during Phase 1)
    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_JWT_SECRET: str = ""
    SUPABASE_STORAGE_BUCKET: str = "product-images"

    # OpenRouter configuration (populated in Phase 4+; optional during Phase 1-3)
    OPENROUTER_API_KEY: str = ""
    OPENROUTER_BASE_URL: str = "https://openrouter.ai/api/v1"
    OPENROUTER_MODEL: str = "openrouter/free"
    OPENROUTER_FALLBACK_MODELS: str = (
        "nvidia/nemotron-3.5-lightning:free,google/gemma-4-26b-a4b-it:free,google/gemma-4-31b-it:free"
    )
    OPENROUTER_TIMEOUT_SECONDS: float = 20.0
    OPENROUTER_MAX_RETRIES: int = 2
    OPENROUTER_SITE_URL: str = "http://localhost:5173"
    OPENROUTER_APP_NAME: str = "VATTARAM AgriVoice"

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse comma-separated or JSON-encoded CORS origin strings."""
        raw = self.CORS_ORIGINS.strip()
        if not raw:
            return []
        if raw.startswith("["):
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, list):
                    return [str(origin).strip() for origin in parsed if str(origin).strip()]
            except json.JSONDecodeError:
                pass
        return [origin.strip() for origin in raw.split(",") if origin.strip()]

    @property
    def supabase_configured(self) -> bool:
        """Return True when minimal Supabase configuration variables are provided."""
        return bool(self.SUPABASE_URL.strip() and self.SUPABASE_ANON_KEY.strip())

    @property
    def supabase_admin_configured(self) -> bool:
        """Return True when Supabase service-role configuration is present server-side."""
        return bool(
            self.SUPABASE_URL.strip() and self.SUPABASE_SERVICE_ROLE_KEY.strip()
        )

    @property
    def openrouter_configured(self) -> bool:
        """Return True when an OpenRouter API key is configured."""
        return bool(self.OPENROUTER_API_KEY.strip())

    @property
    def openrouter_models_list(self) -> list[str]:
        """Ordered list of primary + fallback OpenRouter model identifiers."""
        models: list[str] = []
        primary = self.OPENROUTER_MODEL.strip() or "openrouter/free"
        models.append(primary)
        for item in self.OPENROUTER_FALLBACK_MODELS.split(","):
            candidate = item.strip()
            if candidate and candidate not in models:
                models.append(candidate)
        return models


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
