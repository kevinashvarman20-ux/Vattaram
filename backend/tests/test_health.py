from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.errors import AppException
from app.main import app, create_app


def test_health_endpoint_without_external_credentials() -> None:
    """Health endpoint must return HTTP 200 without Supabase or OpenRouter keys."""
    isolated_settings = Settings(
        SUPABASE_URL="",
        SUPABASE_ANON_KEY="",
        SUPABASE_SERVICE_ROLE_KEY="",
        OPENROUTER_API_KEY="",
    )
    client = TestClient(create_app(isolated_settings))

    response = client.get("/api/v1/health")
    assert response.status_code == 200

    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == "VATTARAM AgriVoice API"
    assert body["version"] == "0.1.0"
    assert body["integrations"]["supabase_configured"] is False
    assert body["integrations"]["openrouter_configured"] is False
    assert body["integrations"]["database_status"] == "not_initialized"
    assert "X-Request-ID" in response.headers

    root_health_response = client.get("/health")
    assert root_health_response.status_code == 200
    assert root_health_response.json()["status"] == "ok"


def test_not_found_returns_structured_error_envelope() -> None:
    """Unknown API routes should return the standard structured error payload."""
    client = TestClient(app)

    response = client.get("/api/v1/does-not-exist")
    assert response.status_code == 404

    body = response.json()
    assert body["success"] is False
    assert body["error"]["code"] == "HTTP_404"
    assert body["error"]["request_id"]
    assert body["error"]["timestamp"]


def test_cors_allows_configured_frontend_origin() -> None:
    """Configured Vite dev origin should receive CORS allow-origin header."""
    client = TestClient(app)

    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_unhandled_and_app_exceptions_return_structured_errors() -> None:
    """Domain exceptions and unhandled exceptions must be serialized safely."""
    test_app = create_app(Settings())

    @test_app.get("/api/v1/_test-app-error")
    async def raise_app_error() -> None:
        raise AppException("Invalid crop query", status_code=400, code="INVALID_QUERY")

    @test_app.get("/api/v1/_test-unexpected-error")
    async def raise_unexpected_error() -> None:
        raise RuntimeError("sensitive internal trace")

    client = TestClient(test_app, raise_server_exceptions=False)

    app_err_res = client.get("/api/v1/_test-app-error")
    assert app_err_res.status_code == 400
    assert app_err_res.json()["error"]["code"] == "INVALID_QUERY"
    assert app_err_res.json()["error"]["message"] == "Invalid crop query"

    unexpected_res = client.get("/api/v1/_test-unexpected-error")
    assert unexpected_res.status_code == 500
    unexpected_body = unexpected_res.json()
    assert unexpected_body["success"] is False
    assert unexpected_body["error"]["code"] == "INTERNAL_SERVER_ERROR"
    assert "sensitive internal trace" not in unexpected_body["error"]["message"]
