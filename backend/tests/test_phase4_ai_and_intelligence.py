from datetime import datetime, timezone
import json

from fastapi.testclient import TestClient
import httpx
import pytest

from app.core.config import Settings, get_settings
from app.core.security import get_token_verifier
from app.database.connection import get_repository
from app.main import app
from app.services.ai_service import AICompletionResult, OpenRouterAIService
from app.services.knowledge_service import KnowledgeService
from app.services.product_matcher import ProductMatcherService, classify_farmer_intent
from app.utils.tamil_normalizer import (
    detect_query_language,
    extract_candidate_tokens,
    normalize_tamil_text,
)
from tests.test_phase3_api_and_security import FakeDatabaseRepository, FakeTokenVerifier


@pytest.fixture()
def ai_test_env():
    repo = FakeDatabaseRepository()
    now = datetime.now(timezone.utc).isoformat()
    # Add a published Groundnut irrigation guide so retrieval & citations are verifiable
    repo.knowledge.append(
        {
            "id": "know-groundnut-irrig",
            "title_en": "Groundnut Critical Irrigation Stages",
            "title_ta": "வேர்க்கடலை முக்கிய நீர்ப்பாசன நிலைகள்",
            "content_en": "Maintain uniform soil moisture at flowering and pegging stages without waterlogging.",
            "content_ta": "வேர்க்கடலை பூக்கும் மற்றும் விழுது இறங்கும் பருவத்தில் நீர் தேங்காமல் சீரான ஈரப்பதத்தைப் பராமரிக்கவும்.",
            "category": "irrigation",
            "source_name": "TNAU Agritech Portal",
            "source_url": None,
            "review_status": "published",
            "published_at": now,
            "created_at": now,
            "updated_at": now,
        }
    )
    # Add a second product + verified regional name for multi-product ambiguity testing
    repo.products.append(
        {
            "id": "prod-sesame",
            "code": "SESAME",
            "standard_name_en": "Sesame",
            "standard_name_ta": "எள்",
            "category": "oilseed_crop",
            "description_en": "Oilseed crop grown in Tamil Nadu.",
            "description_ta": "தமிழ்நாட்டில் பயிரிடப்படும் எண்ணெய் வித்துப் பயிர்.",
            "image_url": None,
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        }
    )
    repo.regional_names.append(
        {
            "id": "rn-sesame-ver",
            "product_id": "prod-sesame",
            "district_id": "dist-tirunelveli",
            "expression": "எள்",
            "normalized_expression": "எள்",
            "language": "ta",
            "expression_type": "standard",
            "verification_status": "verified",
            "verified_by": "expert-1",
            "verified_at": now,
            "verification_notes": "Standard Tamil crop name.",
            "source": "expert_curated",
            "is_seed_data": False,
            "created_at": now,
            "updated_at": now,
        }
    )

    test_settings = Settings(
        OPENROUTER_API_KEY="",
        OPENROUTER_MODEL="openrouter/free",
        OPENROUTER_FALLBACK_MODELS="meta-llama/llama-3.3-70b-instruct:free",
        OPENROUTER_MAX_RETRIES=1,
    )

    app.dependency_overrides[get_repository] = lambda: repo
    app.dependency_overrides[get_token_verifier] = lambda: FakeTokenVerifier()
    app.dependency_overrides[get_settings] = lambda: test_settings

    with TestClient(app) as client:
        yield client, repo, test_settings

    app.dependency_overrides.clear()


def test_tamil_normalizer_and_intent_classification():
    assert normalize_tamil_text("  மல்லாட்டை!! ") == "மல்லாட்டை"
    tokens = extract_candidate_tokens("மல்லாட்டைக்கு எப்போது தண்ணீர் விடலாம்?")
    assert "மல்லாட்டை" in tokens
    assert detect_query_language("கச்சான் என்றால் என்ன") == "ta"
    assert detect_query_language("Groundnut irrigation guide") == "en"

    assert classify_farmer_intent("மல்லாட்டை பயிருக்கு எப்போது தண்ணீர் விடலாம்?") == "irrigation"
    assert classify_farmer_intent("இலைப் புள்ளி நோய் மற்றும் பூச்சிக்கொல்லி மருந்து") == "pest_or_disease"
    assert classify_farmer_intent("மணிலாக்கொட்டை என்றால் எந்தப் பயிர்?") == "crop_identification"
    assert classify_farmer_intent("இன்றைய மழை வானிலை மற்றும் சந்தை விலை") == "weather_or_market"


def test_matcher_distinguishes_pending_verified_and_unknown_without_district_invention(
    ai_test_env,
):
    _, repo, _ = ai_test_env
    matcher = ProductMatcherService(repo)

    # Seed Groundnut terms are pending with district_id=None
    pending_res = matcher.identify("மல்லாட்டைக்கு தண்ணீர் எப்போது?")
    assert pending_res.match_status == "pending_verification"
    assert "Pending" in (pending_res.clarification_prompt_en or "")
    assert len(pending_res.candidates) == 1
    assert pending_res.candidates[0].product.standard_name_en == "Groundnut"
    assert pending_res.candidates[0].matched_expressions[0].district_id is None
    assert "மல்லாட்டை" in pending_res.candidates[0].pending_alternatives
    assert "வேர்க்கடலை" in pending_res.candidates[0].verified_alternatives

    # Standard verified Groundnut term
    verified_res = matcher.identify("வேர்க்கடலை சாகுபடி")
    assert verified_res.match_status == "verified"
    assert verified_res.clarification_needed is False
    assert verified_res.candidates[0].product.standard_name_en == "Groundnut"

    # Unknown regional phrase offers contribution rather than guessing
    unknown_res = matcher.identify("முற்றிலும் அறியாத பயிர் xyz123")
    assert unknown_res.match_status == "unknown"
    assert unknown_res.offer_contribution is True
    assert unknown_res.candidates == []

    # Shared ambiguous phrase hitting two crops sets match_status="ambiguous"
    repo.regional_names.append(
        {
            "id": "rn-ambig-1",
            "product_id": "prod-groundnut",
            "district_id": None,
            "expression": "கடலைப்பயிர்",
            "normalized_expression": "கடலைப்பயிர்",
            "language": "ta",
            "expression_type": "colloquial",
            "verification_status": "verified",
            "verified_by": "expert-1",
            "verified_at": datetime.now(timezone.utc).isoformat(),
            "verification_notes": "Verified.",
            "source": "expert_curated",
            "is_seed_data": False,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
    )
    repo.regional_names.append(
        {
            "id": "rn-ambig-2",
            "product_id": "prod-sesame",
            "district_id": None,
            "expression": "கடலைப்பயிர்",
            "normalized_expression": "கடலைப்பயிர்",
            "language": "ta",
            "expression_type": "colloquial",
            "verification_status": "verified",
            "verified_by": "expert-1",
            "verified_at": datetime.now(timezone.utc).isoformat(),
            "verification_notes": "Verified.",
            "source": "expert_curated",
            "is_seed_data": False,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
    )
    ambig_res = matcher.identify("கடலைப்பயிர்")
    assert ambig_res.match_status == "ambiguous"
    assert ambig_res.clarification_needed is True
    assert len(ambig_res.candidates) >= 2


def test_knowledge_retrieval_excludes_drafts_and_flags_high_risk(ai_test_env):
    client, repo, _ = ai_test_env
    service = KnowledgeService(repo)

    citations, recommend_ref, safety_note = service.retrieve_relevant(
        query="வேர்க்கடலை பூச்சிக்கொல்லி மருந்து அளவு என்ன?",
        intent="pest_or_disease",
        product_terms=["வேர்க்கடலை", "Groundnut"],
    )
    assert all(c.review_status == "published" for c in citations)
    assert not any(c.id == "know-draft" for c in citations)
    assert recommend_ref is True
    assert safety_note is not None

    # Endpoint search ?q= must also return only published knowledge for public users
    resp = client.get("/api/v1/knowledge?q=irrigation")
    assert resp.status_code == 200
    ids = [item["id"] for item in resp.json()]
    assert "know-groundnut-irrig" in ids
    assert "know-draft" not in ids


@pytest.fixture()
def anyio_backend():
    return "asyncio"


@pytest.mark.anyio
async def test_openrouter_service_mocked_success_fallback_and_timeout():
    # 1. Unconfigured API key returns not_configured without calling network
    unconfigured = OpenRouterAIService(Settings(OPENROUTER_API_KEY=""))
    res_unconf = await unconfigured.generate_completion(
        [{"role": "user", "content": "Hello"}]
    )
    assert res_unconf.provider_status == "not_configured"
    assert res_unconf.text is None

    # 2. Primary model 429 -> fallback model 200 OK
    called_models: list[str] = []

    def handler_fallback(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content.decode("utf-8"))
        called_models.append(body["model"])
        if body["model"] == "openrouter/free":
            return httpx.Response(429, json={"error": "rate_limited"})
        return httpx.Response(
            200,
            json={
                "model": body["model"],
                "choices": [
                    {
                        "message": {
                            "content": "வேர்க்கடலை பூக்கும் பருவத்தில் சீரான ஈரப்பதம் தேவை."
                        }
                    }
                ],
            },
        )

    async with httpx.AsyncClient(
        transport=httpx.MockTransport(handler_fallback)
    ) as client:
        svc = OpenRouterAIService(
            Settings(
                OPENROUTER_API_KEY="test-key-never-logged",
                OPENROUTER_MODEL="openrouter/free",
                OPENROUTER_FALLBACK_MODELS="meta-llama/llama-3.3-70b-instruct:free",
                OPENROUTER_MAX_RETRIES=0,
            ),
            http_client=client,
        )
        res_ok = await svc.generate_completion(
            [{"role": "user", "content": "மல்லாட்டை பாசனம்"}]
        )
        assert res_ok.provider_status == "ok"
        assert res_ok.model_used == "meta-llama/llama-3.3-70b-instruct:free"
        assert "வேர்க்கடலை" in (res_ok.text or "")
        assert called_models == [
            "openrouter/free",
            "meta-llama/llama-3.3-70b-instruct:free",
        ]

    # 3. Timeout returns fallback_after_error cleanly
    def handler_timeout(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("Timed out", request=request)

    async with httpx.AsyncClient(
        transport=httpx.MockTransport(handler_timeout)
    ) as timeout_client:
        svc_timeout = OpenRouterAIService(
            Settings(
                OPENROUTER_API_KEY="test-key",
                OPENROUTER_MODEL="openrouter/free",
                OPENROUTER_FALLBACK_MODELS="",
                OPENROUTER_MAX_RETRIES=0,
            ),
            http_client=timeout_client,
        )
        res_to = await svc_timeout.generate_completion(
            [{"role": "user", "content": "மல்லாட்டை"}]
        )
        assert res_to.provider_status == "fallback_after_error"
        assert res_to.text is None

    # 4. Repeated 503 returns fallback_after_error cleanly
    def handler_503(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(503, json={"error": "upstream unavailable"})

    async with httpx.AsyncClient(
        transport=httpx.MockTransport(handler_503)
    ) as client_503:
        svc_503 = OpenRouterAIService(
            Settings(
                OPENROUTER_API_KEY="test-key",
                OPENROUTER_MODEL="openrouter/free",
                OPENROUTER_FALLBACK_MODELS="",
                OPENROUTER_MAX_RETRIES=0,
            ),
            http_client=client_503,
        )
        res_503 = await svc_503.generate_completion(
            [{"role": "user", "content": "மல்லாட்டை"}]
        )
        assert res_503.provider_status == "fallback_after_error"
        assert res_503.text is None

    # 5. Timeout on primary model switches immediately to next fallback model within budget
    timeout_switch_calls: list[str] = []

    def handler_timeout_then_ok(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content.decode("utf-8"))
        timeout_switch_calls.append(body["model"])
        if body["model"] == "openrouter/free":
            raise httpx.ReadTimeout("Slow primary", request=request)
        return httpx.Response(
            200,
            json={
                "model": body["model"],
                "choices": [
                    {"message": {"content": "வேர்க்கடலை தகவல் சரிபார்க்கப்பட்டது."}}
                ],
            },
        )

    async with httpx.AsyncClient(
        transport=httpx.MockTransport(handler_timeout_then_ok)
    ) as switch_client:
        svc_switch = OpenRouterAIService(
            Settings(
                OPENROUTER_API_KEY="test-key",
                OPENROUTER_MODEL="openrouter/free",
                OPENROUTER_FALLBACK_MODELS="nvidia/nemotron-3.5-lightning:free",
                OPENROUTER_MAX_RETRIES=2,
            ),
            http_client=switch_client,
        )
        res_switch = await svc_switch.generate_completion(
            [{"role": "user", "content": "மல்லாட்டை"}]
        )
        assert res_switch.provider_status == "ok"
        assert timeout_switch_calls == [
            "openrouter/free",
            "nvidia/nemotron-3.5-lightning:free",
        ]


def test_assistant_endpoints_and_consent_enforcement(ai_test_env, monkeypatch):
    client, _, _ = ai_test_env

    # /assistant/identify endpoint works for Tamil colloquial query
    id_resp = client.post(
        "/api/v1/assistant/identify",
        json={"query": "கச்சான் என்றால் எந்தப் பயிர்?"},
    )
    assert id_resp.status_code == 200
    id_data = id_resp.json()
    assert id_data["match_status"] == "pending_verification"
    assert id_data["candidates"][0]["product"]["standard_name_en"] == "Groundnut"

    # /assistant/chat gracefully returns DB-grounded Tamil fallback when OpenRouter is unconfigured
    chat_fallback = client.post(
        "/api/v1/assistant/chat",
        json={
            "query": "மல்லாட்டை பயிருக்கு எப்போது தண்ணீர் விடலாம்?",
            "response_language": "ta",
            "consent_to_store": True,  # unauthenticated must NOT persist!
        },
    )
    assert chat_fallback.status_code == 200
    cf_data = chat_fallback.json()
    assert cf_data["ai_provider_status"] == "not_configured"
    assert cf_data["messages_persisted"] is False
    assert cf_data["session_id"] is None
    assert "வேர்க்கடலை" in cf_data["response_text"]

    # Monkeypatch OpenRouter completion for live AI simulation + consented persistence check
    async def fake_generate(self, messages):
        # Verify anti-fabrication rules are present in system prompt
        system_msg = messages[0]["content"]
        assert "NEVER invent district" in system_msg
        assert "NEVER fabricate" in system_msg
        return AICompletionResult(
            text="மல்லாட்டை (வேர்க்கடலை) பூக்கும் மற்றும் விழுது இறங்கும் பருவத்தில் நீர் தேங்காமல் பாசனம் செய்யவும்.",
            provider_status="ok",
            model_used="openrouter/free",
        )

    monkeypatch.setattr(OpenRouterAIService, "generate_completion", fake_generate)

    # Authenticated farmer with consent_to_store=False does NOT persist
    no_consent = client.post(
        "/api/v1/assistant/chat",
        headers={"Authorization": "Bearer token-farmer-1"},
        json={
            "query": "மல்லாட்டைக்கு தண்ணீர் எப்போது?",
            "response_language": "ta",
            "consent_to_store": False,
        },
    )
    assert no_consent.status_code == 200
    assert no_consent.json()["messages_persisted"] is False
    assert no_consent.json()["session_id"] is None

    # Authenticated farmer with consent_to_store=True persists session + messages
    with_consent = client.post(
        "/api/v1/assistant/chat",
        headers={"Authorization": "Bearer token-farmer-1"},
        json={
            "query": "மல்லாட்டைக்கு தண்ணீர் எப்போது?",
            "response_language": "ta",
            "consent_to_store": True,
        },
    )
    assert with_consent.status_code == 200
    wc_data = with_consent.json()
    assert wc_data["ai_provider_status"] == "ok"
    assert wc_data["messages_persisted"] is True
    session_id = wc_data["session_id"]
    assert session_id is not None

    # Owner lists consented sessions and reads messages
    sess_list = client.get(
        "/api/v1/conversations",
        headers={"Authorization": "Bearer token-farmer-1"},
    )
    assert sess_list.status_code == 200
    assert any(s["id"] == session_id for s in sess_list.json())

    msg_list = client.get(
        f"/api/v1/conversations/{session_id}/messages",
        headers={"Authorization": "Bearer token-farmer-1"},
    )
    assert msg_list.status_code == 200
    assert len(msg_list.json()) == 2

    # Different farmer CANNOT access or mutate Farmer 1's conversation
    other_read = client.get(
        f"/api/v1/conversations/{session_id}/messages",
        headers={"Authorization": "Bearer token-farmer-2"},
    )
    assert other_read.status_code == 404

    # Revoking consent hides session and returns 403 on direct message read
    revoke = client.patch(
        f"/api/v1/conversations/{session_id}/consent",
        headers={"Authorization": "Bearer token-farmer-1"},
        json={"consent_to_store": False},
    )
    assert revoke.status_code == 200
    assert revoke.json()["consent_to_store"] is False

    sess_after = client.get(
        "/api/v1/conversations",
        headers={"Authorization": "Bearer token-farmer-1"},
    )
    assert not any(s["id"] == session_id for s in sess_after.json())

    msg_after = client.get(
        f"/api/v1/conversations/{session_id}/messages",
        headers={"Authorization": "Bearer token-farmer-1"},
    )
    assert msg_after.status_code == 403
