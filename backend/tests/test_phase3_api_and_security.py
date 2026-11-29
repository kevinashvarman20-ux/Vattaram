from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from uuid import uuid4

from fastapi.testclient import TestClient
import pytest

from app.core.config import Settings, get_settings
from app.core.errors import AppException
from app.core.security import TokenIdentity, TokenVerifier, get_token_verifier
from app.database.connection import get_repository
from app.main import create_app
from app.utils.tamil_normalizer import normalize_tamil_text


class FakeDatabaseRepository:
    """In-memory repository modeling Supabase tables, RLS isolation, and constraints for tests."""

    def __init__(self) -> None:
        now = datetime.now(timezone.utc).isoformat()
        self.districts: list[dict[str, Any]] = [
            {"id": "dist-tirunelveli", "name": "Tirunelveli", "name_ta": "திருநெல்வேலி", "state": "Tamil Nadu", "is_active": True, "created_at": now},
            {"id": "dist-thanjavur", "name": "Thanjavur", "name_ta": "தஞ்சாவூர்", "state": "Tamil Nadu", "is_active": True, "created_at": now},
            {"id": "dist-coimbatore", "name": "Coimbatore", "name_ta": "கோயம்புத்தூர்", "state": "Tamil Nadu", "is_active": True, "created_at": now},
        ]
        self.profiles: dict[str, dict[str, Any]] = {
            "farmer-1": {
                "id": "farmer-1",
                "full_name": "Farmer One",
                "phone": "9876543210",
                "email": "farmer1@example.com",
                "role": "farmer",
                "district_id": "dist-tirunelveli",
                "preferred_language": "ta",
                "speech_language": "ta-IN",
                "is_active": True,
                "created_at": now,
                "updated_at": now,
            },
            "farmer-2": {
                "id": "farmer-2",
                "full_name": "Farmer Two",
                "phone": "9876543211",
                "email": "farmer2@example.com",
                "role": "farmer",
                "district_id": "dist-thanjavur",
                "preferred_language": "ta",
                "speech_language": "ta-IN",
                "is_active": True,
                "created_at": now,
                "updated_at": now,
            },
            "expert-1": {
                "id": "expert-1",
                "full_name": "Dr. Expert",
                "phone": None,
                "email": "expert@example.com",
                "role": "expert",
                "district_id": "dist-coimbatore",
                "preferred_language": "ta",
                "speech_language": "ta-IN",
                "is_active": True,
                "created_at": now,
                "updated_at": now,
            },
            "admin-1": {
                "id": "admin-1",
                "full_name": "Admin User",
                "phone": None,
                "email": "admin@example.com",
                "role": "admin",
                "district_id": None,
                "preferred_language": "en",
                "speech_language": "ta-IN",
                "is_active": True,
                "created_at": now,
                "updated_at": now,
            },
        }
        self.products: list[dict[str, Any]] = [
            {
                "id": "prod-groundnut",
                "code": "AGR-OIL-001",
                "standard_name_en": "Groundnut",
                "standard_name_ta": "வேர்க்கடலை",
                "category": "oilseed_crop",
                "description_en": "Oilseed demonstration crop",
                "description_ta": "எண்ணெய் வித்துப் பயிர்",
                "image_url": None,
                "is_active": True,
                "created_at": now,
                "updated_at": now,
            }
        ]
        # Seed Groundnut expressions strictly as pending + unassigned district_id=None
        # plus one verified standard entry to verify verified vs unverified isolation.
        self.regional_names: list[dict[str, Any]] = [
            {
                "id": "rn-seed-1",
                "product_id": "prod-groundnut",
                "district_id": None,
                "expression": "வேர்க்கடலை",
                "normalized_expression": normalize_tamil_text("வேர்க்கடலை"),
                "language": "ta",
                "expression_type": "standard",
                "verification_status": "verified",
                "source": "verified_test_entry",
                "is_seed_data": False,
                "verification_notes": None,
                "created_at": now,
                "updated_at": now,
            },
            *[
                {
                    "id": f"rn-seed-{idx}",
                    "product_id": "prod-groundnut",
                    "district_id": None,
                    "expression": term,
                    "normalized_expression": normalize_tamil_text(term),
                    "language": "ta",
                    "expression_type": "colloquial",
                    "verification_status": "pending",
                    "source": "phase3_groundnut_demo_seed",
                    "is_seed_data": True,
                    "verification_notes": None,
                    "created_at": now,
                    "updated_at": now,
                }
                for idx, term in enumerate(
                    [
                        "நிலக்கடலை",
                        "மல்லாட்டை",
                        "மல்லாக்கொட்டை",
                        "மணிலாக்கொட்டை",
                        "கடலைக்காய்",
                        "கச்சான்",
                    ],
                    start=2,
                )
            ],
        ]
        self.contributions: list[dict[str, Any]] = []
        self.verification_logs: list[dict[str, Any]] = []
        self.knowledge: list[dict[str, Any]] = [
            {
                "id": "know-pub",
                "title_en": "Published Guide",
                "title_ta": "வெளியிடப்பட்ட வழிகாட்டி",
                "content_en": "Verified farming tip",
                "content_ta": "சரிபார்க்கப்பட்ட வேளாண் தகவல்",
                "category": "cultivation",
                "source_name": "TNAU Bulletin",
                "source_url": None,
                "review_status": "published",
                "published_at": now,
                "created_at": now,
                "updated_at": now,
            },
            {
                "id": "know-draft",
                "title_en": "Internal Draft",
                "title_ta": "உள் வரைவு",
                "content_en": "Unreviewed draft",
                "content_ta": "ஆய்வு செய்யப்படாத வரைவு",
                "category": "pest_management",
                "source_name": "Draft",
                "source_url": None,
                "review_status": "draft",
                "published_at": None,
                "created_at": now,
                "updated_at": now,
            },
        ]
        self.referrals: list[dict[str, Any]] = []
        self.conversation_sessions: dict[str, dict[str, Any]] = {}
        self.conversation_messages: list[dict[str, Any]] = []
        self.audit_logs: list[dict[str, Any]] = []

    def get_profile(self, user_id: str) -> dict[str, Any] | None:
        return self.profiles.get(user_id)

    def create_profile_if_missing(
        self, user_id: str, email: str | None, full_name: str = "Farmer"
    ) -> dict[str, Any]:
        if user_id in self.profiles:
            return self.profiles[user_id]
        now = datetime.now(timezone.utc).isoformat()
        profile = {
            "id": user_id,
            "full_name": full_name,
            "phone": None,
            "email": email,
            "role": "farmer",
            "district_id": None,
            "preferred_language": "ta",
            "speech_language": "ta-IN",
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        }
        self.profiles[user_id] = profile
        return profile

    def update_profile(
        self, user_id: str, fields: dict[str, Any]
    ) -> dict[str, Any] | None:
        prof = self.profiles.get(user_id)
        if not prof:
            return None
        for k, v in fields.items():
            if k != "role":
                prof[k] = v
        prof["updated_at"] = datetime.now(timezone.utc).isoformat()
        return prof

    def list_profiles(self, role: str | None = None) -> list[dict[str, Any]]:
        return [
            p for p in self.profiles.values() if role is None or p["role"] == role
        ]

    def list_districts(self, active_only: bool = True) -> list[dict[str, Any]]:
        return [d for d in self.districts if not active_only or d["is_active"]]

    def get_district(self, district_id: str) -> dict[str, Any] | None:
        return next((d for d in self.districts if d["id"] == district_id), None)

    def list_products(
        self, active_only: bool = True, category: str | None = None
    ) -> list[dict[str, Any]]:
        return [
            p
            for p in self.products
            if (not active_only or p["is_active"])
            and (category is None or p["category"] == category)
        ]

    def get_product(self, product_id: str) -> dict[str, Any] | None:
        return next((p for p in self.products if p["id"] == product_id), None)

    def create_product(self, payload: dict[str, Any]) -> dict[str, Any]:
        now = datetime.now(timezone.utc).isoformat()
        item = {"id": f"prod-{uuid4()}", **payload, "created_at": now, "updated_at": now}
        self.products.append(item)
        return item

    def update_product(
        self, product_id: str, fields: dict[str, Any]
    ) -> dict[str, Any] | None:
        prod = self.get_product(product_id)
        if not prod:
            return None
        prod.update(fields)
        prod["updated_at"] = datetime.now(timezone.utc).isoformat()
        return prod

    def list_regional_names(
        self,
        *,
        product_id: str | None = None,
        district_id: str | None = None,
        language: str | None = None,
        status: str | None = None,
        include_unverified: bool = False,
    ) -> list[dict[str, Any]]:
        rows = self.regional_names
        if product_id:
            rows = [r for r in rows if r["product_id"] == product_id]
        if district_id:
            rows = [r for r in rows if r["district_id"] == district_id]
        if language:
            rows = [r for r in rows if r["language"] == language]
        if not include_unverified:
            rows = [r for r in rows if r["verification_status"] == "verified"]
        elif status:
            rows = [r for r in rows if r["verification_status"] == status]
        return rows

    def search_regional_names(
        self,
        *,
        normalized_query: str,
        district_id: str | None = None,
        include_unverified: bool = False,
    ) -> list[dict[str, Any]]:
        rows = self.list_regional_names(
            district_id=district_id, include_unverified=include_unverified
        )
        return [r for r in rows if normalized_query in r["normalized_expression"]]

    def get_regional_name(self, vocabulary_id: str) -> dict[str, Any] | None:
        return next((r for r in self.regional_names if r["id"] == vocabulary_id), None)

    def update_regional_name(
        self, vocabulary_id: str, fields: dict[str, Any]
    ) -> dict[str, Any] | None:
        rn = self.get_regional_name(vocabulary_id)
        if not rn:
            return None
        rn.update(fields)
        rn["updated_at"] = datetime.now(timezone.utc).isoformat()
        return rn

    def upsert_verified_regional_name(
        self, payload: dict[str, Any]
    ) -> dict[str, Any]:
        for row in self.regional_names:
            if (
                row["product_id"] == payload["product_id"]
                and row["normalized_expression"] == payload["normalized_expression"]
                and row["district_id"] == payload.get("district_id")
            ):
                row["verification_status"] = "verified"
                row["verified_by"] = payload.get("verified_by")
                row["verification_notes"] = payload.get("verification_notes")
                row["is_seed_data"] = False
                return row
        now = datetime.now(timezone.utc).isoformat()
        item = {"id": f"rn-{uuid4()}", **payload, "created_at": now, "updated_at": now}
        self.regional_names.append(item)
        return item

    def create_contribution(self, payload: dict[str, Any]) -> dict[str, Any]:
        now = datetime.now(timezone.utc).isoformat()
        item = {
            "id": f"contrib-{uuid4()}",
            **payload,
            "submitted_at": now,
            "reviewed_at": None,
        }
        self.contributions.append(item)
        return item

    def list_contributions_by_farmer(self, farmer_id: str) -> list[dict[str, Any]]:
        return [c for c in self.contributions if c["farmer_id"] == farmer_id]

    def list_pending_contributions(self) -> list[dict[str, Any]]:
        return [
            c
            for c in self.contributions
            if c["status"] in ("pending", "clarification_required")
        ]

    def get_contribution(self, contribution_id: str) -> dict[str, Any] | None:
        return next((c for c in self.contributions if c["id"] == contribution_id), None)

    def update_contribution(
        self, contribution_id: str, fields: dict[str, Any]
    ) -> dict[str, Any] | None:
        c = self.get_contribution(contribution_id)
        if not c:
            return None
        c.update(fields)
        return c

    def create_verification_log(self, payload: dict[str, Any]) -> dict[str, Any]:
        item = {
            "id": f"vlog-{uuid4()}",
            **payload,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        self.verification_logs.append(item)
        return item

    def list_verification_logs(self, limit: int = 100) -> list[dict[str, Any]]:
        return list(reversed(self.verification_logs))[:limit]

    def list_knowledge(
        self, *, category: str | None = None, include_unpublished: bool = False
    ) -> list[dict[str, Any]]:
        return [
            k
            for k in self.knowledge
            if (category is None or k["category"] == category)
            and (include_unpublished or k["review_status"] == "published")
        ]

    def get_knowledge(self, knowledge_id: str) -> dict[str, Any] | None:
        return next((k for k in self.knowledge if k["id"] == knowledge_id), None)

    def create_knowledge(self, payload: dict[str, Any]) -> dict[str, Any]:
        now = datetime.now(timezone.utc).isoformat()
        item = {"id": f"know-{uuid4()}", **payload, "created_at": now, "updated_at": now}
        self.knowledge.append(item)
        return item

    def update_knowledge(
        self, knowledge_id: str, fields: dict[str, Any]
    ) -> dict[str, Any] | None:
        item = self.get_knowledge(knowledge_id)
        if not item:
            return None
        item.update(fields)
        item["updated_at"] = datetime.now(timezone.utc).isoformat()
        return item

    def create_referral(self, payload: dict[str, Any]) -> dict[str, Any]:
        now = datetime.now(timezone.utc).isoformat()
        item = {"id": f"ref-{uuid4()}", **payload, "created_at": now, "resolved_at": None}
        self.referrals.append(item)
        return item

    def list_referrals_by_farmer(self, farmer_id: str) -> list[dict[str, Any]]:
        return [r for r in self.referrals if r["farmer_id"] == farmer_id]

    def list_all_referrals(self) -> list[dict[str, Any]]:
        return list(reversed(self.referrals))

    def get_referral(self, referral_id: str) -> dict[str, Any] | None:
        return next((r for r in self.referrals if r["id"] == referral_id), None)

    def update_referral(
        self, referral_id: str, fields: dict[str, Any]
    ) -> dict[str, Any] | None:
        ref = self.get_referral(referral_id)
        if not ref:
            return None
        ref.update(fields)
        return ref

    def create_conversation_session(self, payload: dict[str, Any]) -> dict[str, Any]:
        now = datetime.now(timezone.utc).isoformat()
        item = {"id": f"sess-{uuid4()}", **payload, "created_at": now, "updated_at": now}
        self.conversation_sessions[item["id"]] = item
        return item

    def get_conversation_session(self, session_id: str) -> dict[str, Any] | None:
        return self.conversation_sessions.get(session_id)

    def list_conversation_sessions(
        self, farmer_id: str, consented_only: bool = True
    ) -> list[dict[str, Any]]:
        return [
            s
            for s in self.conversation_sessions.values()
            if s["farmer_id"] == farmer_id
            and (not consented_only or bool(s.get("consent_to_store")))
        ]

    def list_consented_conversations(self, limit: int = 50) -> list[dict[str, Any]]:
        return [
            s for s in self.conversation_sessions.values() if bool(s.get("consent_to_store"))
        ][:limit]

    def list_conversation_messages(self, session_id: str) -> list[dict[str, Any]]:
        return [m for m in self.conversation_messages if m["session_id"] == session_id]

    def update_conversation_consent(
        self, session_id: str, consent_to_store: bool
    ) -> dict[str, Any] | None:
        sess = self.conversation_sessions.get(session_id)
        if not sess:
            return None
        sess["consent_to_store"] = consent_to_store
        sess["updated_at"] = datetime.now(timezone.utc).isoformat()
        return sess

    def add_conversation_message(self, payload: dict[str, Any]) -> dict[str, Any]:
        session = self.get_conversation_session(payload["session_id"])
        if not session or not session.get("consent_to_store"):
            raise AppException(
                "Conversation messages cannot be stored without explicit farmer consent.",
                status_code=403,
                code="CONSENT_REQUIRED",
            )
        item = {
            "id": f"msg-{uuid4()}",
            **payload,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        self.conversation_messages.append(item)
        return item

    def create_audit_log(self, payload: dict[str, Any]) -> dict[str, Any]:
        item = {
            "id": f"audit-{uuid4()}",
            **payload,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        self.audit_logs.append(item)
        return item


class FakeTokenVerifier(TokenVerifier):
    TOKENS = {
        "token-farmer-1": TokenIdentity("farmer-1", "farmer1@example.com", "Farmer One"),
        "token-farmer-2": TokenIdentity("farmer-2", "farmer2@example.com", "Farmer Two"),
        "token-expert-1": TokenIdentity("expert-1", "expert@example.com", "Dr. Expert"),
        "token-admin-1": TokenIdentity("admin-1", "admin@example.com", "Admin User"),
        "token-new-signup": TokenIdentity("new-user-99", "new@example.com", "New Farmer"),
    }

    def verify(self, token: str, settings: Settings) -> TokenIdentity:
        if token not in self.TOKENS:
            raise AppException(
                "Invalid or expired authentication token.",
                status_code=401,
                code="INVALID_TOKEN",
            )
        return self.TOKENS[token]


@pytest.fixture()
def isolated_env():
    repo = FakeDatabaseRepository()
    test_app = create_app(Settings(SUPABASE_URL="", SUPABASE_ANON_KEY="", SUPABASE_SERVICE_ROLE_KEY=""))
    test_app.dependency_overrides[get_repository] = lambda: repo
    test_app.dependency_overrides[get_token_verifier] = lambda: FakeTokenVerifier()
    return TestClient(test_app), repo


def _auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_unconfigured_database_returns_503_honestly() -> None:
    app = create_app(
        Settings(SUPABASE_URL="", SUPABASE_ANON_KEY="", SUPABASE_SERVICE_ROLE_KEY="")
    )
    app.dependency_overrides[get_settings] = lambda: Settings(
        SUPABASE_URL="", SUPABASE_ANON_KEY="", SUPABASE_SERVICE_ROLE_KEY=""
    )
    client = TestClient(app)

    res = client.get("/api/v1/districts")
    assert res.status_code == 503
    assert res.json()["error"]["code"] == "DATABASE_NOT_CONFIGURED"


def test_unauthorized_requests_blocked_across_protected_endpoints(isolated_env) -> None:
    client, _ = isolated_env

    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/v1/profiles/me", headers=_auth("bad-token")).status_code == 401
    assert client.post("/api/v1/contributions", json={"expression": "test", "product_id": "prod-groundnut"}).status_code == 401
    assert client.get("/api/v1/verification/pending").status_code == 401
    assert client.get("/api/v1/referrals/me").status_code == 401


def test_profile_auto_provisioning_and_role_escalation_prevention(isolated_env) -> None:
    client, repo = isolated_env

    # New signup automatically gets 'farmer' role (never privileged)
    me_res = client.get("/api/v1/auth/me", headers=_auth("token-new-signup"))
    assert me_res.status_code == 200
    assert me_res.json()["role"] == "farmer"
    assert repo.get_profile("new-user-99")["role"] == "farmer"

    # Expert cannot grant themselves administrator privileges via profile update
    esc_res = client.put(
        "/api/v1/profiles/me",
        headers=_auth("token-expert-1"),
        json={"role": "admin"},
    )
    assert esc_res.status_code == 422
    assert repo.get_profile("expert-1")["role"] == "expert"

    # Permitted fields update cleanly
    ok_res = client.put(
        "/api/v1/profiles/me",
        headers=_auth("token-farmer-1"),
        json={"preferred_language": "en", "speech_language": "ta-IN"},
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["preferred_language"] == "en"
    assert ok_res.json()["speech_language"] == "ta-IN"


def test_districts_products_and_admin_permissions(isolated_env) -> None:
    client, _ = isolated_env

    districts = client.get("/api/districts").json()
    assert [d["name"] for d in districts] == ["Coimbatore", "Thanjavur", "Tirunelveli"] or {
        d["name"] for d in districts
    } == {"Tirunelveli", "Thanjavur", "Coimbatore"}

    products = client.get("/api/products").json()
    assert products[0]["standard_name_en"] == "Groundnut"
    assert products[0]["standard_name_ta"] == "வேர்க்கடலை"

    # Farmers and experts cannot create or update standardized products
    for tok in ("token-farmer-1", "token-expert-1"):
        res = client.post(
            "/api/v1/products",
            headers=_auth(tok),
            json={"standard_name_en": "Paddy", "standard_name_ta": "நெல்", "category": "cereal_crop"},
        )
        assert res.status_code == 403

    # Admin can create and update products
    created = client.post(
        "/api/v1/products",
        headers=_auth("token-admin-1"),
        json={"standard_name_en": "Paddy", "standard_name_ta": "நெல்", "category": "cereal_crop"},
    )
    assert created.status_code == 201
    prod_id = created.json()["id"]

    updated = client.put(
        f"/api/v1/products/{prod_id}",
        headers=_auth("token-admin-1"),
        json={"description_ta": "நெல் பயிர்"},
    )
    assert updated.status_code == 200
    assert updated.json()["description_ta"] == "நெல் பயிர்"


def test_unverified_vocabulary_not_exposed_as_verified_and_nullable_districts(isolated_env) -> None:
    client, _ = isolated_env

    # Public and Farmer callers must NOT see pending seed entries even if requesting include_unverified=true
    public_vocab = client.get("/api/v1/vocabulary?include_unverified=true").json()
    assert all(v["verification_status"] == "verified" for v in public_vocab)
    assert all(v["district_id"] is None for v in public_vocab)

    farmer_search = client.get(
        "/api/v1/vocabulary/search?q=மல்லாட்டை&include_unverified=true",
        headers=_auth("token-farmer-1"),
    ).json()
    assert farmer_search == []

    # Direct lookup of an unverified vocabulary ID is blocked for farmers
    assert (
        client.get(
            "/api/v1/vocabulary/rn-seed-3", headers=_auth("token-farmer-1")
        ).status_code
        == 404
    )

    # Expert can inspect pending seed expressions and verify nullable districts
    expert_search = client.get(
        "/api/v1/vocabulary/search?q=மல்லாட்டை&include_unverified=true",
        headers=_auth("token-expert-1"),
    ).json()
    assert len(expert_search) == 1
    assert expert_search[0]["verification_status"] == "pending"
    assert expert_search[0]["district_id"] is None
    assert expert_search[0]["is_seed_data"] is True


def test_contributions_isolation_and_verification_rbac(isolated_env) -> None:
    client, repo = isolated_env

    # Farmer 1 submits local expression with unknown district (None)
    sub = client.post(
        "/api/v1/contributions",
        headers=_auth("token-farmer-1"),
        json={
            "expression": "  மல்லாட்டை  ",
            "product_id": "prod-groundnut",
            "district_id": None,
            "language": "ta",
            "description": "Colloquial name for groundnut.",
        },
    )
    assert sub.status_code == 201
    contrib_id = sub.json()["id"]
    assert sub.json()["status"] == "pending"
    assert sub.json()["district_id"] is None

    # Farmer 2 cannot read Farmer 1's contributions
    f2_list = client.get("/api/v1/contributions/me", headers=_auth("token-farmer-2")).json()
    assert f2_list == []

    # Farmer cannot view pending verification queue or approve contributions
    assert client.get("/api/v1/verification/pending", headers=_auth("token-farmer-1")).status_code == 403
    assert (
        client.post(
            f"/api/v1/verification/{contrib_id}/approve",
            headers=_auth("token-farmer-1"),
            json={"notes": "self approve"},
        ).status_code
        == 403
    )

    # Expert views pending and approves contribution
    pending = client.get("/api/v1/verification/pending", headers=_auth("token-expert-1")).json()
    assert len(pending) == 1

    approved = client.post(
        f"/api/v1/verification/{contrib_id}/approve",
        headers=_auth("token-expert-1"),
        json={"notes": "Confirmed colloquial Tamil term for groundnut."},
    )
    assert approved.status_code == 200
    assert approved.json()["new_status"] == "verified"
    assert approved.json()["regional_name_id"] is not None
    assert len(repo.verification_logs) == 1
    assert len(repo.audit_logs) == 1

    # Now public search discovers the newly verified term without inventing a district
    search_after = client.get("/api/v1/vocabulary/search?q=மல்லாட்டை").json()
    assert len(search_after) == 1
    assert search_after[0]["verification_status"] == "verified"
    assert search_after[0]["district_id"] is None


def test_knowledge_referrals_and_conversation_consent_enforcement(isolated_env) -> None:
    client, repo = isolated_env

    # Public sees only published knowledge
    pub_list = client.get("/api/v1/knowledge").json()
    assert [k["id"] for k in pub_list] == ["know-pub"]
    assert client.get("/api/v1/knowledge/know-draft").status_code == 404

    # Farmer referrals isolation
    ref = client.post(
        "/api/v1/referrals",
        headers=_auth("token-farmer-1"),
        json={"query": "Leaf spots on groundnut", "category": "disease_awareness"},
    )
    assert ref.status_code == 201
    assert len(client.get("/api/v1/referrals/me", headers=_auth("token-farmer-1")).json()) == 1
    assert client.get("/api/v1/referrals/me", headers=_auth("token-farmer-2")).json() == []

    # Conversation consent enforcement
    no_consent_sess = repo.create_conversation_session(
        {"farmer_id": "farmer-1", "title": "Private", "consent_to_store": False}
    )
    with pytest.raises(AppException) as exc_info:
        repo.add_conversation_message(
            {
                "session_id": no_consent_sess["id"],
                "sender": "farmer",
                "message_text": "Hello",
                "language": "ta-IN",
            }
        )
    assert exc_info.value.code == "CONSENT_REQUIRED"

    consented_sess = repo.create_conversation_session(
        {"farmer_id": "farmer-1", "title": "Saved", "consent_to_store": True}
    )
    saved_msg = repo.add_conversation_message(
        {
            "session_id": consented_sess["id"],
            "sender": "farmer",
            "message_text": "மல்லாட்டை",
            "language": "ta-IN",
        }
    )
    assert saved_msg["message_text"] == "மல்லாட்டை"


def test_sql_migrations_and_seed_integrity() -> None:
    root = Path(__file__).resolve().parents[2]
    schema_sql = (root / "database" / "migrations" / "001_initial_schema.sql").read_text(
        encoding="utf-8"
    )
    rls_sql = (root / "database" / "migrations" / "002_rls_and_triggers.sql").read_text(
        encoding="utf-8"
    )
    seed_sql = (root / "database" / "seed" / "001_pilot_data.sql").read_text(
        encoding="utf-8"
    )

    required_tables = [
        "districts",
        "profiles",
        "products",
        "regional_names",
        "vocabulary_contributions",
        "verification_logs",
        "agricultural_knowledge",
        "expert_referrals",
        "conversation_sessions",
        "conversation_messages",
        "audit_logs",
    ]
    for tbl in required_tables:
        assert f"CREATE TABLE IF NOT EXISTS public.{tbl}" in schema_sql
        assert f"ALTER TABLE public.{tbl} ENABLE ROW LEVEL SECURITY" in rls_sql

    assert "prevent_self_role_escalation" in rls_sql
    assert "enforce_conversation_consent" in rls_sql

    for district in ("Tirunelveli", "Thanjavur", "Coimbatore"):
        assert district in seed_sql
    for expr in (
        "வேர்க்கடலை",
        "நிலக்கடலை",
        "மல்லாட்டை",
        "மல்லாக்கொட்டை",
        "மணிலாக்கொட்டை",
        "கடலைக்காய்",
        "கச்சான்",
    ):
        assert expr in seed_sql
    assert "'pending'" in seed_sql
    assert "'verified'" not in seed_sql


def test_es256_token_verification_routes_to_jwks_even_with_hs256_secret(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Supabase ES256 tokens must verify via JWKS even when SUPABASE_JWT_SECRET is populated."""
    from cryptography.hazmat.primitives.asymmetric import ec
    import jwt as pyjwt

    private_key = ec.generate_private_key(ec.SECP256R1())
    public_key = private_key.public_key()

    token = pyjwt.encode(
        {
            "sub": "es256-user-1",
            "email": "es256@example.com",
            "aud": "authenticated",
            "user_metadata": {"full_name": "ES256 Farmer"},
        },
        private_key,
        algorithm="ES256",
        headers={"kid": "test-kid"},
    )

    class _FakeSigningKey:
        key = public_key

    class _FakeJWKClient:
        def get_signing_key_from_jwt(self, _tok: str):
            return _FakeSigningKey()

    monkeypatch.setattr(
        "app.core.security._get_jwk_client", lambda _url: _FakeJWKClient()
    )

    verifier = TokenVerifier()
    identity = verifier.verify(
        token,
        Settings(
            SUPABASE_URL="https://example.supabase.co",
            SUPABASE_ANON_KEY="anon",
            SUPABASE_JWT_SECRET="hs256-secret-should-not-break-es256",
        ),
    )
    assert identity.user_id == "es256-user-1"
    assert identity.email == "es256@example.com"
    assert identity.full_name == "ES256 Farmer"
