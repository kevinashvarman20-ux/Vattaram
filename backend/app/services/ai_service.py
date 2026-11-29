import asyncio
from dataclasses import dataclass
import logging
import time

import httpx

from app.core.config import Settings
from app.schemas.assistant import AIProviderStatus

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class AICompletionResult:
    text: str | None
    provider_status: AIProviderStatus
    model_used: str | None = None


class OpenRouterAIService:
    """
    Server-side OpenRouter client with configurable models, timeouts,
    transient retry handling, and fallback model support.
    """

    def __init__(
        self,
        settings: Settings,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        self._settings = settings
        self._http_client = http_client

    async def generate_completion(
        self, messages: list[dict[str, str]]
    ) -> AICompletionResult:
        if not self._settings.openrouter_configured:
            return AICompletionResult(
                text=None,
                provider_status="not_configured",
                model_used=None,
            )

        endpoint = (
            f"{self._settings.OPENROUTER_BASE_URL.strip().rstrip('/')}"
            "/chat/completions"
        )
        headers = {
            "Authorization": f"Bearer {self._settings.OPENROUTER_API_KEY.strip()}",
            "Content-Type": "application/json",
            "HTTP-Referer": self._settings.OPENROUTER_SITE_URL,
            "X-Title": self._settings.OPENROUTER_APP_NAME,
        }

        models = self._settings.openrouter_models_list
        max_attempts = max(1, self._settings.OPENROUTER_MAX_RETRIES + 1)
        base_timeout = max(float(self._settings.OPENROUTER_TIMEOUT_SECONDS), 2.0)
        deadline = time.monotonic() + base_timeout

        owns_client = self._http_client is None
        client = self._http_client or httpx.AsyncClient(timeout=base_timeout)

        try:
            for model in models:
                remaining = deadline - time.monotonic()
                if remaining <= 0.5:
                    break
                has_next_model = model != models[-1]
                payload = {
                    "model": model,
                    "messages": messages,
                    "temperature": 0.2,
                    "max_tokens": 1600,
                }
                for attempt in range(1, max_attempts + 1):
                    remaining = deadline - time.monotonic()
                    if remaining <= 0.5:
                        break
                    per_request_timeout = (
                        min(remaining, min(base_timeout, 9.0))
                        if has_next_model
                        else min(remaining, base_timeout)
                    )
                    try:
                        response = await client.post(
                            endpoint,
                            json=payload,
                            headers=headers,
                            timeout=per_request_timeout,
                        )
                        if response.status_code == 200:
                            data = response.json()
                            choices = data.get("choices") or []
                            if choices:
                                content = (
                                    choices[0]
                                    .get("message", {})
                                    .get("content")
                                )
                                if isinstance(content, str) and content.strip():
                                    resolved_model = str(
                                        data.get("model") or model
                                    )
                                    return AICompletionResult(
                                        text=content.strip(),
                                        provider_status="ok",
                                        model_used=resolved_model,
                                    )
                            logger.warning(
                                "OpenRouter returned empty content for model=%s",
                                model,
                            )
                            break

                        if response.status_code in (429, 500, 502, 503, 504):
                            logger.warning(
                                "OpenRouter transient status=%s model=%s attempt=%s",
                                response.status_code,
                                model,
                                attempt,
                            )
                            if response.status_code == 429 and has_next_model:
                                break
                            if attempt < max_attempts and (deadline - time.monotonic()) > 1.5:
                                await asyncio.sleep(0.25 * attempt)
                                continue
                            break

                        # Non-retryable model error (e.g. 404/400) -> try next fallback model
                        logger.warning(
                            "OpenRouter status=%s model=%s; switching fallback if available.",
                            response.status_code,
                            model,
                        )
                        break

                    except (httpx.TimeoutException, httpx.HTTPError) as exc:
                        logger.warning(
                            "OpenRouter transport error (%s) model=%s attempt=%s",
                            type(exc).__name__,
                            model,
                            attempt,
                        )
                        if has_next_model:
                            break
                        if attempt < max_attempts and (deadline - time.monotonic()) > 1.5:
                            await asyncio.sleep(0.25 * attempt)
                            continue
                        break
        finally:
            if owns_client:
                await client.aclose()

        return AICompletionResult(
            text=None,
            provider_status="fallback_after_error",
            model_used=None,
        )
