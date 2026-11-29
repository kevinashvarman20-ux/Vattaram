from typing import Any

from supabase import Client

from app.core.errors import AppException


class SupabaseRepository:
    """Supabase PostgREST data access layer."""

    def __init__(self, client: Client) -> None:
        self._client = client

    @staticmethod
    def _first_or_none(query: Any) -> dict[str, Any] | None:
        res = query.limit(1).execute()
        rows = getattr(res, "data", None) or []
        return rows[0] if rows else None

    def get_profile(self, user_id: str) -> dict[str, Any] | None:
        return self._first_or_none(
            self._client.table("profiles").select("*").eq("id", user_id)
        )

    def create_profile_if_missing(
        self, user_id: str, email: str | None, full_name: str = "Farmer"
    ) -> dict[str, Any]:
        existing = self.get_profile(user_id)
        if existing:
            return existing
        res = (
            self._client.table("profiles")
            .insert(
                {
                    "id": user_id,
                    "email": email,
                    "full_name": full_name,
                    "role": "farmer",
                }
            )
            .execute()
        )
        return res.data[0]

    def update_profile(
        self, user_id: str, fields: dict[str, Any]
    ) -> dict[str, Any] | None:
        safe_fields = {k: v for k, v in fields.items() if k != "role"}
        if not safe_fields:
            return self.get_profile(user_id)
        res = (
            self._client.table("profiles")
            .update(safe_fields)
            .eq("id", user_id)
            .execute()
        )
        return res.data[0] if res.data else None

    def list_profiles(
        self, role: str | None = None
    ) -> list[dict[str, Any]]:
        query = (
            self._client.table("profiles")
            .select("*")
            .order("created_at", desc=True)
        )
        if role:
            query = query.eq("role", role)
        return query.execute().data or []

    def list_districts(self, active_only: bool = True) -> list[dict[str, Any]]:
        query = self._client.table("districts").select("*").order("name")
        if active_only:
            query = query.eq("is_active", True)
        return query.execute().data or []

    def get_district(self, district_id: str) -> dict[str, Any] | None:
        return self._first_or_none(
            self._client.table("districts").select("*").eq("id", district_id)
        )

    def list_products(
        self, active_only: bool = True, category: str | None = None
    ) -> list[dict[str, Any]]:
        query = (
            self._client.table("products")
            .select("*")
            .order("standard_name_en")
        )
        if active_only:
            query = query.eq("is_active", True)
        if category:
            query = query.eq("category", category)
        return query.execute().data or []

    def get_product(self, product_id: str) -> dict[str, Any] | None:
        return self._first_or_none(
            self._client.table("products").select("*").eq("id", product_id)
        )

    def create_product(self, payload: dict[str, Any]) -> dict[str, Any]:
        res = self._client.table("products").insert(payload).execute()
        return res.data[0]

    def update_product(
        self, product_id: str, fields: dict[str, Any]
    ) -> dict[str, Any] | None:
        res = (
            self._client.table("products")
            .update(fields)
            .eq("id", product_id)
            .execute()
        )
        return res.data[0] if res.data else None

    def list_profiles(
        self, role: str | None = None
    ) -> list[dict[str, Any]]:
        query = (
            self._client.table("profiles")
            .select("*")
            .order("created_at", desc=True)
        )
        if role:
            query = query.eq("role", role)
        return query.execute().data or []

    def list_regional_names(
        self,
        *,
        product_id: str | None = None,
        district_id: str | None = None,
        language: str | None = None,
        status: str | None = None,
        include_unverified: bool = False,
    ) -> list[dict[str, Any]]:
        query = (
            self._client.table("regional_names")
            .select("*")
            .order("expression")
        )
        if product_id:
            query = query.eq("product_id", product_id)
        if district_id:
            query = query.eq("district_id", district_id)
        if language:
            query = query.eq("language", language)
        if not include_unverified:
            query = query.eq("verification_status", "verified")
        elif status:
            query = query.eq("verification_status", status)
        return query.execute().data or []

    def search_regional_names(
        self,
        *,
        normalized_query: str,
        district_id: str | None = None,
        include_unverified: bool = False,
    ) -> list[dict[str, Any]]:
        query = (
            self._client.table("regional_names")
            .select("*")
            .ilike("normalized_expression", f"%{normalized_query}%")
            .order("expression")
        )
        if district_id:
            query = query.eq("district_id", district_id)
        if not include_unverified:
            query = query.eq("verification_status", "verified")
        return query.execute().data or []

    def get_regional_name(self, vocabulary_id: str) -> dict[str, Any] | None:
        return self._first_or_none(
            self._client.table("regional_names")
            .select("*")
            .eq("id", vocabulary_id)
        )

    def update_regional_name(
        self, vocabulary_id: str, fields: dict[str, Any]
    ) -> dict[str, Any] | None:
        res = (
            self._client.table("regional_names")
            .update(fields)
            .eq("id", vocabulary_id)
            .execute()
        )
        return res.data[0] if res.data else None

    def upsert_verified_regional_name(
        self, payload: dict[str, Any]
    ) -> dict[str, Any]:
        query = (
            self._client.table("regional_names")
            .select("*")
            .eq("product_id", payload["product_id"])
            .eq("normalized_expression", payload["normalized_expression"])
        )
        if payload.get("district_id"):
            query = query.eq("district_id", payload["district_id"])
        else:
            query = query.is_("district_id", "null")

        existing = self._first_or_none(query)
        if existing:
            res = (
                self._client.table("regional_names")
                .update(
                    {
                        "verification_status": "verified",
                        "verified_by": payload.get("verified_by"),
                        "verification_notes": payload.get("verification_notes"),
                        "is_seed_data": False,
                    }
                )
                .eq("id", existing["id"])
                .execute()
            )
            return res.data[0]

        res = self._client.table("regional_names").insert(payload).execute()
        return res.data[0]

    def create_contribution(self, payload: dict[str, Any]) -> dict[str, Any]:
        res = (
            self._client.table("vocabulary_contributions")
            .insert(payload)
            .execute()
        )
        return res.data[0]

    def list_contributions_by_farmer(
        self, farmer_id: str
    ) -> list[dict[str, Any]]:
        res = (
            self._client.table("vocabulary_contributions")
            .select("*")
            .eq("farmer_id", farmer_id)
            .order("submitted_at", desc=True)
            .execute()
        )
        return res.data or []

    def list_pending_contributions(self) -> list[dict[str, Any]]:
        res = (
            self._client.table("vocabulary_contributions")
            .select("*")
            .in_("status", ["pending", "clarification_required"])
            .order("submitted_at", desc=False)
            .execute()
        )
        return res.data or []

    def get_contribution(self, contribution_id: str) -> dict[str, Any] | None:
        return self._first_or_none(
            self._client.table("vocabulary_contributions")
            .select("*")
            .eq("id", contribution_id)
        )

    def update_contribution(
        self, contribution_id: str, fields: dict[str, Any]
    ) -> dict[str, Any] | None:
        res = (
            self._client.table("vocabulary_contributions")
            .update(fields)
            .eq("id", contribution_id)
            .execute()
        )
        return res.data[0] if res.data else None

    def list_profiles(
        self, role: str | None = None
    ) -> list[dict[str, Any]]:
        query = (
            self._client.table("profiles")
            .select("*")
            .order("created_at", desc=True)
        )
        if role:
            query = query.eq("role", role)
        return query.execute().data or []

    def create_verification_log(
        self, payload: dict[str, Any]
    ) -> dict[str, Any]:
        res = (
            self._client.table("verification_logs").insert(payload).execute()
        )
        return res.data[0]

    def list_verification_logs(self, limit: int = 100) -> list[dict[str, Any]]:
        res = (
            self._client.table("verification_logs")
            .select("*")
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
        )
        return res.data or []

    def list_knowledge(
        self,
        *,
        category: str | None = None,
        include_unpublished: bool = False,
    ) -> list[dict[str, Any]]:
        query = (
            self._client.table("agricultural_knowledge")
            .select("*")
            .order("updated_at", desc=True)
        )
        if category:
            query = query.eq("category", category)
        if not include_unpublished:
            query = query.eq("review_status", "published")
        return query.execute().data or []

    def get_knowledge(self, knowledge_id: str) -> dict[str, Any] | None:
        return self._first_or_none(
            self._client.table("agricultural_knowledge")
            .select("*")
            .eq("id", knowledge_id)
        )

    def create_knowledge(self, payload: dict[str, Any]) -> dict[str, Any]:
        res = (
            self._client.table("agricultural_knowledge")
            .insert(payload)
            .execute()
        )
        return res.data[0]

    def update_knowledge(
        self, knowledge_id: str, fields: dict[str, Any]
    ) -> dict[str, Any] | None:
        res = (
            self._client.table("agricultural_knowledge")
            .update(fields)
            .eq("id", knowledge_id)
            .execute()
        )
        return res.data[0] if res.data else None

    def create_referral(self, payload: dict[str, Any]) -> dict[str, Any]:
        res = self._client.table("expert_referrals").insert(payload).execute()
        return res.data[0]

    def list_referrals_by_farmer(self, farmer_id: str) -> list[dict[str, Any]]:
        res = (
            self._client.table("expert_referrals")
            .select("*")
            .eq("farmer_id", farmer_id)
            .order("created_at", desc=True)
            .execute()
        )
        return res.data or []

    def list_all_referrals(self) -> list[dict[str, Any]]:
        res = (
            self._client.table("expert_referrals")
            .select("*")
            .order("created_at", desc=True)
            .execute()
        )
        return res.data or []

    def get_referral(self, referral_id: str) -> dict[str, Any] | None:
        return self._first_or_none(
            self._client.table("expert_referrals")
            .select("*")
            .eq("id", referral_id)
        )

    def update_referral(
        self, referral_id: str, fields: dict[str, Any]
    ) -> dict[str, Any] | None:
        res = (
            self._client.table("expert_referrals")
            .update(fields)
            .eq("id", referral_id)
            .execute()
        )
        return res.data[0] if res.data else None

    def create_conversation_session(
        self, payload: dict[str, Any]
    ) -> dict[str, Any]:
        res = (
            self._client.table("conversation_sessions")
            .insert(payload)
            .execute()
        )
        return res.data[0]

    def get_conversation_session(self, session_id: str) -> dict[str, Any] | None:
        return self._first_or_none(
            self._client.table("conversation_sessions")
            .select("*")
            .eq("id", session_id)
        )

    def list_conversation_sessions(
        self, farmer_id: str, consented_only: bool = True
    ) -> list[dict[str, Any]]:
        query = (
            self._client.table("conversation_sessions")
            .select("*")
            .eq("farmer_id", farmer_id)
            .order("updated_at", desc=True)
        )
        if consented_only:
            query = query.eq("consent_to_store", True)
        return query.execute().data or []

    def list_consented_conversations(
        self, limit: int = 50
    ) -> list[dict[str, Any]]:
        res = (
            self._client.table("conversation_sessions")
            .select("*")
            .eq("consent_to_store", True)
            .order("updated_at", desc=True)
            .limit(limit)
            .execute()
        )
        return res.data or []

    def list_conversation_messages(
        self, session_id: str
    ) -> list[dict[str, Any]]:
        session = self.get_conversation_session(session_id)
        if not session or not session.get("consent_to_store"):
            return []
        res = (
            self._client.table("conversation_messages")
            .select("*")
            .eq("session_id", session_id)
            .order("created_at", desc=False)
            .execute()
        )
        return res.data or []

    def update_conversation_consent(
        self, session_id: str, consent_to_store: bool
    ) -> dict[str, Any] | None:
        res = (
            self._client.table("conversation_sessions")
            .update({"consent_to_store": consent_to_store})
            .eq("id", session_id)
            .execute()
        )
        return res.data[0] if res.data else None

    def list_profiles(
        self, role: str | None = None
    ) -> list[dict[str, Any]]:
        query = (
            self._client.table("profiles")
            .select("*")
            .order("created_at", desc=True)
        )
        if role:
            query = query.eq("role", role)
        return query.execute().data or []

    def add_conversation_message(
        self, payload: dict[str, Any]
    ) -> dict[str, Any]:
        session = self.get_conversation_session(payload["session_id"])
        if not session or not session.get("consent_to_store"):
            raise AppException(
                "Conversation messages cannot be stored without explicit farmer consent.",
                status_code=403,
                code="CONSENT_REQUIRED",
            )
        res = (
            self._client.table("conversation_messages")
            .insert(payload)
            .execute()
        )
        return res.data[0]

    def create_audit_log(self, payload: dict[str, Any]) -> dict[str, Any]:
        res = self._client.table("audit_logs").insert(payload).execute()
        return res.data[0]
