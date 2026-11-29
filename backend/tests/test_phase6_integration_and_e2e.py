from datetime import datetime, timezone

from fastapi.testclient import TestClient
import pytest

from app.core.config import Settings, get_settings
from app.core.security import get_token_verifier
from app.database.connection import get_repository
from app.main import app
from app.services.ai_service import AICompletionResult, OpenRouterAIService
from tests.test_phase3_api_and_security import FakeDatabaseRepository, FakeTokenVerifier


@pytest.fixture()
def full_system_env():
    repo = FakeDatabaseRepository()
    now = datetime.now(timezone.utc).isoformat()
    repo.knowledge.append(
        {
            "id": "know-groundnut-irrig-p6",
            "title_en": "Groundnut Moisture & Critical Irrigation",
            "title_ta": "வேர்க்கடலை முக்கிய நீர்ப்பாசன நிலைகள்",
            "content_en": "Keep even moisture during pegging and flowering without waterlogging.",
            "content_ta": "பூக்கும் மற்றும் விழுது இறங்கும் பருவத்தில் நீர் தேங்காமல் சீரான ஈரப்பதத்தைப் பராமரிக்கவும்.",
            "category": "irrigation",
            "source_name": "TNAU Agritech Portal",
            "source_url": None,
            "review_status": "published",
            "published_at": now,
            "created_at": now,
            "updated_at": now,
        }
    )

    settings = Settings(OPENROUTER_API_KEY="", OPENROUTER_MODEL="openrouter/free")
    app.dependency_overrides[get_repository] = lambda: repo
    app.dependency_overrides[get_token_verifier] = lambda: FakeTokenVerifier()
    app.dependency_overrides[get_settings] = lambda: settings

    with TestClient(app) as client:
        yield client, repo

    app.dependency_overrides.clear()


def test_end_to_end_farmer_to_admin_verified_vocabulary_and_ai_flow(
    full_system_env, monkeypatch
):
    client, repo = full_system_env

    async def fake_ai(self, messages):
        return AICompletionResult(
            text="மல்லாட்டை (வேர்க்கடலை) பூக்கும் மற்றும் விழுது இறங்கும் பருவத்தில் சீரான ஈரப்பதம் தேவை.",
            provider_status="ok",
            model_used="openrouter/free",
        )

    monkeypatch.setattr(OpenRouterAIService, "generate_completion", fake_ai)

    # 1. Farmer auto-provisions profile -> strict role='farmer'
    me_resp = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer token-new-signup"},
    )
    assert me_resp.status_code == 200
    assert me_resp.json()["role"] == "farmer"

    # 2. Farmer updates district without being able to promote role
    upd_ok = client.put(
        "/api/v1/profiles/me",
        headers={"Authorization": "Bearer token-new-signup"},
        json={"district_id": "dist-tirunelveli", "preferred_language": "ta"},
    )
    assert upd_ok.status_code == 200
    assert upd_ok.json()["district_id"] == "dist-tirunelveli"

    role_escalate = client.put(
        "/api/v1/profiles/me",
        headers={"Authorization": "Bearer token-new-signup"},
        json={"role": "admin"},
    )
    assert role_escalate.status_code == 422

    # 3-7. Farmer queries assistant with regional Tamil term (pending seed) + gets grounded answer
    chat1 = client.post(
        "/api/v1/assistant/chat",
        headers={"Authorization": "Bearer token-new-signup"},
        json={
            "query": "மல்லாட்டை பயிருக்கு எப்போது தண்ணீர் விடலாம்?",
            "district_id": "dist-tirunelveli",
            "response_language": "ta",
            "consent_to_store": True,
        },
    )
    assert chat1.status_code == 200
    c1 = chat1.json()
    assert c1["identification"]["candidates"][0]["product"]["standard_name_en"] == "Groundnut"
    assert c1["identification"]["match_status"] == "pending_verification"
    assert c1["messages_persisted"] is True
    sess_id = c1["session_id"]

    # 8. Follow-up question reuses consented session_id
    chat2 = client.post(
        "/api/v1/assistant/chat",
        headers={"Authorization": "Bearer token-new-signup"},
        json={
            "query": "அறுவடை எப்போது செய்யலாம்?",
            "district_id": "dist-tirunelveli",
            "response_language": "ta",
            "session_id": sess_id,
            "consent_to_store": True,
        },
    )
    assert chat2.status_code == 200
    assert chat2.json()["session_id"] == sess_id

    msgs = client.get(
        f"/api/v1/conversations/{sess_id}/messages",
        headers={"Authorization": "Bearer token-new-signup"},
    )
    assert msgs.status_code == 200
    assert len(msgs.json()) == 4

    # 9-10. Farmer contributes new regional name (no assumed district) -> starts pending
    contrib_resp = client.post(
        "/api/v1/contributions",
        headers={"Authorization": "Bearer token-new-signup"},
        json={
            "expression": "புதுமல்லாட்டை",
            "product_id": "prod-groundnut",
            "district_id": None,
            "language": "ta",
            "description": "திருநெல்வேலி பகுதியில் பேசப்படும் வழக்கு",
        },
    )
    assert contrib_resp.status_code == 201
    contrib_data = contrib_resp.json()
    assert contrib_data["status"] == "pending"
    assert contrib_data["district_id"] is None

    # Public search does NOT expose pending contribution before review
    pre_search = client.get("/api/v1/vocabulary/search", params={"q": "புதுமல்லாட்டை"})
    assert pre_search.status_code == 200
    assert pre_search.json() == []

    # 11-12. Admin reviews and approves submission (keeps district_id=None — never invented!)
    approve_resp = client.post(
        f"/api/v1/verification/{contrib_data['id']}/approve",
        headers={"Authorization": "Bearer token-admin-1"},
        json={"notes": "Approved after field verification."},
    )
    assert approve_resp.status_code == 200
    assert approve_resp.json()["new_status"] == "verified"

    # 13. Verified vocabulary is now searchable AND remains unassigned to any invented district
    post_search = client.get("/api/v1/vocabulary/search", params={"q": "புதுமல்லாட்டை"})
    assert post_search.status_code == 200
    assert len(post_search.json()) == 1
    assert post_search.json()[0]["verification_status"] == "verified"
    assert post_search.json()[0]["district_id"] is None
    vocab_id = post_search.json()[0]["id"]

    # Admin updates vocabulary status via PATCH /vocabulary/{id}/status cleanly
    patch_vocab = client.patch(
        f"/api/v1/vocabulary/{vocab_id}/status",
        headers={"Authorization": "Bearer token-admin-1"},
        json={"status": "clarification_required", "notes": "Verify spelling variant."},
    )
    assert patch_vocab.status_code == 200
    assert patch_vocab.json()["verification_status"] == "clarification_required"
    assert patch_vocab.json()["district_id"] is None

    # Expert history includes both decisions
    hist = client.get(
        "/api/v1/verification/history",
        headers={"Authorization": "Bearer token-expert-1"},
    )
    assert hist.status_code == 200
    assert len(hist.json()) >= 2


def test_phase6_knowledge_referral_farmers_and_rbac(full_system_env):
    client, _ = full_system_env

    # Farmer cannot access admin/expert routes
    assert (
        client.get(
            "/api/v1/profiles/farmers",
            headers={"Authorization": "Bearer token-farmer-1"},
        ).status_code
        == 403
    )
    assert (
        client.get(
            "/api/v1/conversations/consented",
            headers={"Authorization": "Bearer token-farmer-1"},
        ).status_code
        == 403
    )
    assert (
        client.get(
            "/api/v1/referrals",
            headers={"Authorization": "Bearer token-farmer-1"},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/knowledge",
            headers={"Authorization": "Bearer token-farmer-1"},
            json={
                "title_en": "Test Guide",
                "title_ta": "சோதனை வழிகாட்டி",
                "content_en": "Sufficient length content for knowledge item.",
                "content_ta": "போதுமான நீளமுள்ள தமிழ் வேளாண் வழிகாட்டுதல்.",
                "category": "cultivation",
                "source_name": "TNAU",
            },
        ).status_code
        == 403
    )

    # Expert creates draft -> hidden publicly -> publishes -> visible via /knowledge
    created_k = client.post(
        "/api/v1/knowledge",
        headers={"Authorization": "Bearer token-expert-1"},
        json={
            "title_en": "Groundnut Leaf Spot Advice",
            "title_ta": "வேர்க்கடலை இலைப் புள்ளி ஆலோசனை",
            "content_en": "Inspect leaves after rain and confirm treatment dose with local officer.",
            "content_ta": "மழைக்குப் பிறகு இலைகளைச் சரிபார்த்து வேளாண் அலுவலரிடம் மருந்து அளவை உறுதிப்படுத்தவும்.",
            "category": "disease_awareness",
            "source_name": "TNAU Research",
            "review_status": "under_review",
        },
    )
    assert created_k.status_code == 201
    k_id = created_k.json()["id"]
    assert all(row["id"] != k_id for row in client.get("/api/v1/knowledge").json())

    pub_k = client.put(
        f"/api/v1/knowledge/{k_id}",
        headers={"Authorization": "Bearer token-expert-1"},
        json={"review_status": "published"},
    )
    assert pub_k.status_code == 200
    assert pub_k.json()["review_status"] == "published"
    assert any(row["id"] == k_id for row in client.get("/api/v1/knowledge").json())

    # Farmer submits referral -> Expert answers -> Farmer sees answer
    ref = client.post(
        "/api/v1/referrals",
        headers={"Authorization": "Bearer token-farmer-1"},
        json={
            "query": "மல்லாட்டை இலையில் மஞ்சள் புள்ளிகள் தெரிகின்றன.",
            "category": "disease_awareness",
            "district_id": "dist-tirunelveli",
            "priority": "high",
        },
    )
    assert ref.status_code == 201
    ref_id = ref.json()["id"]

    expert_list = client.get(
        "/api/v1/referrals",
        headers={"Authorization": "Bearer token-expert-1"},
    )
    assert expert_list.status_code == 200
    assert any(r["id"] == ref_id for r in expert_list.json())

    answered = client.post(
        f"/api/v1/referrals/{ref_id}/respond",
        headers={"Authorization": "Bearer token-expert-1"},
        json={"expert_response": "உள்ளூர் வேளாண் மையத்தில் இலை மாதிரி காட்டி பரிந்துரை பெறவும்."},
    )
    assert answered.status_code == 200
    assert answered.json()["status"] == "answered"

    # Farmer 1 sees their referral answered; Farmer 2 cannot see Farmer 1's referral
    my_refs = client.get(
        "/api/v1/referrals/me",
        headers={"Authorization": "Bearer token-farmer-1"},
    )
    assert my_refs.json()[0]["expert_response"] is not None
    f2_refs = client.get(
        "/api/v1/referrals/me",
        headers={"Authorization": "Bearer token-farmer-2"},
    )
    assert f2_refs.json() == []

    # Admin farmer list masks phone numbers cleanly
    farmers_resp = client.get(
        "/api/v1/profiles/farmers",
        headers={"Authorization": "Bearer token-admin-1"},
    )
    assert farmers_resp.status_code == 200
    assert all("phone_masked" in f for f in farmers_resp.json())
