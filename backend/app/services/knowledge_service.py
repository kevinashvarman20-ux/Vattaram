from datetime import datetime, timezone
from typing import Any

from app.core.errors import AppException
from app.core.security import AuthenticatedUser
from app.database.repositories.base import DatabaseRepository
from app.models.enums import KnowledgeCategory, KnowledgeReviewStatus, UserRole
from app.schemas.assistant import FarmerIntent, KnowledgeCitation
from app.schemas.knowledge import KnowledgeCreateRequest, KnowledgeUpdateRequest
from app.utils.tamil_normalizer import extract_candidate_tokens, normalize_tamil_text

_INTENT_CATEGORY_MAP: dict[FarmerIntent, list[KnowledgeCategory]] = {
    "irrigation": [KnowledgeCategory.IRRIGATION, KnowledgeCategory.CULTIVATION],
    "pest_or_disease": [
        KnowledgeCategory.PEST_MANAGEMENT,
        KnowledgeCategory.DISEASE_AWARENESS,
    ],
    "cultivation_guidance": [
        KnowledgeCategory.CULTIVATION,
        KnowledgeCategory.CROP_SELECTION,
    ],
    "weather_or_market": [
        KnowledgeCategory.WEATHER,
        KnowledgeCategory.MARKET_INFORMATION,
        KnowledgeCategory.GOVERNMENT_SCHEMES,
    ],
    "crop_identification": [KnowledgeCategory.CROP_SELECTION],
    "general_agri_query": [],
}

_HIGH_RISK_KEYWORDS = (
    "மருந்து",
    "பூச்சிக்கொல்லி",
    "களைக்கொல்லி",
    "அளவு",
    "pesticide",
    "insecticide",
    "herbicide",
    "fungicide",
    "dosage",
    "spray",
    "chemical",
    "நோய்",
    "disease",
)


class KnowledgeService:
    """Service retrieving reviewed bilingual agricultural guidance."""

    def __init__(self, repo: DatabaseRepository) -> None:
        self._repo = repo

    @staticmethod
    def _is_staff(user: AuthenticatedUser | None) -> bool:
        return user is not None and user.role in (
            UserRole.EXPERT,
            UserRole.ADMIN,
        )

    def list_knowledge(
        self,
        *,
        category: str | None = None,
        query: str | None = None,
        include_unpublished: bool = False,
        user: AuthenticatedUser | None = None,
    ) -> list[dict[str, Any]]:
        allow_unpublished = include_unpublished and self._is_staff(user)
        rows = self._repo.list_knowledge(
            category=category, include_unpublished=allow_unpublished
        )
        if query and query.strip():
            tokens = extract_candidate_tokens(query)
            scored: list[tuple[int, dict[str, Any]]] = []
            for row in rows:
                haystack = normalize_tamil_text(
                    " ".join(
                        [
                            row.get("title_en", ""),
                            row.get("title_ta", ""),
                            row.get("content_en", ""),
                            row.get("content_ta", ""),
                        ]
                    )
                )
                hits = sum(1 for tok in tokens if tok in haystack)
                if hits > 0:
                    scored.append((hits, row))
            scored.sort(key=lambda pair: pair[0], reverse=True)
            return [pair[1] for pair in scored]
        return rows

    def get_knowledge_item(
        self, knowledge_id: str, user: AuthenticatedUser | None = None
    ) -> dict[str, Any]:
        item = self._repo.get_knowledge(knowledge_id)
        if not item:
            raise AppException(
                "Knowledge article not found.",
                status_code=404,
                code="KNOWLEDGE_NOT_FOUND",
            )
        if (
            item.get("review_status") != KnowledgeReviewStatus.PUBLISHED.value
            and not self._is_staff(user)
        ):
            raise AppException(
                "Knowledge article not found.",
                status_code=404,
                code="KNOWLEDGE_NOT_FOUND",
            )
        return item

    def create_knowledge(
        self, payload: KnowledgeCreateRequest, actor: AuthenticatedUser
    ) -> dict[str, Any]:
        if not self._is_staff(actor):
            raise AppException(
                "Expert or administrator role required.",
                status_code=403,
                code="FORBIDDEN",
            )
        published_at = (
            datetime.now(timezone.utc).isoformat()
            if payload.review_status == KnowledgeReviewStatus.PUBLISHED
            else None
        )
        created = self._repo.create_knowledge(
            {
                "title_en": payload.title_en.strip(),
                "title_ta": payload.title_ta.strip(),
                "content_en": payload.content_en.strip(),
                "content_ta": payload.content_ta.strip(),
                "category": payload.category.value,
                "source_name": payload.source_name.strip(),
                "source_url": payload.source_url,
                "review_status": payload.review_status.value,
                "created_by": actor.id,
                "reviewed_by": actor.id,
                "published_at": published_at,
            }
        )
        self._repo.create_audit_log(
            {
                "user_id": actor.id,
                "action": "knowledge.created",
                "entity_type": "agricultural_knowledge",
                "entity_id": created["id"],
                "details": {"review_status": created.get("review_status")},
            }
        )
        return created

    def update_knowledge(
        self,
        knowledge_id: str,
        payload: KnowledgeUpdateRequest,
        actor: AuthenticatedUser,
    ) -> dict[str, Any]:
        if not self._is_staff(actor):
            raise AppException(
                "Expert or administrator role required.",
                status_code=403,
                code="FORBIDDEN",
            )
        existing = self._repo.get_knowledge(knowledge_id)
        if not existing:
            raise AppException(
                "Knowledge article not found.",
                status_code=404,
                code="KNOWLEDGE_NOT_FOUND",
            )
        fields = payload.model_dump(exclude_unset=True)
        if "category" in fields and fields["category"] is not None:
            fields["category"] = payload.category.value  # type: ignore[union-attr]
        if "review_status" in fields and fields["review_status"] is not None:
            status_val = payload.review_status.value  # type: ignore[union-attr]
            fields["review_status"] = status_val
            if (
                status_val == KnowledgeReviewStatus.PUBLISHED.value
                and not existing.get("published_at")
            ):
                fields["published_at"] = datetime.now(timezone.utc).isoformat()
        fields["reviewed_by"] = actor.id
        updated = self._repo.update_knowledge(knowledge_id, fields)
        if not updated:
            raise AppException(
                "Knowledge article not found.",
                status_code=404,
                code="KNOWLEDGE_NOT_FOUND",
            )
        self._repo.create_audit_log(
            {
                "user_id": actor.id,
                "action": "knowledge.updated",
                "entity_type": "agricultural_knowledge",
                "entity_id": knowledge_id,
                "details": {"review_status": updated.get("review_status")},
            }
        )
        return updated

    def retrieve_relevant(
        self,
        *,
        query: str,
        intent: FarmerIntent,
        product_terms: list[str] | None = None,
        limit: int = 3,
    ) -> tuple[list[KnowledgeCitation], bool, str | None]:
        """
        Retrieve ONLY published Supabase agricultural_knowledge records relevant
        to the farmer's query, plus risk/referral flags.
        """
        published = self._repo.list_knowledge(include_unpublished=False)
        tokens = extract_candidate_tokens(query)
        for term in product_terms or []:
            norm_term = normalize_tamil_text(term)
            if norm_term and norm_term not in tokens:
                tokens.append(norm_term)

        preferred_cats = {
            c.value for c in _INTENT_CATEGORY_MAP.get(intent, [])
        }
        scored: list[tuple[int, dict[str, Any]]] = []
        for row in published:
            haystack = normalize_tamil_text(
                " ".join(
                    [
                        row.get("title_en", ""),
                        row.get("title_ta", ""),
                        row.get("content_en", ""),
                        row.get("content_ta", ""),
                    ]
                )
            )
            score = sum(2 for tok in tokens if tok in haystack)
            if row.get("category") in preferred_cats:
                score += 1
            if score > 0:
                scored.append((score, row))

        scored.sort(key=lambda pair: pair[0], reverse=True)
        citations = [
            KnowledgeCitation(
                id=str(row["id"]),
                title_en=row["title_en"],
                title_ta=row["title_ta"],
                content_en=row["content_en"],
                content_ta=row["content_ta"],
                category=KnowledgeCategory(row["category"]),
                source_name=row["source_name"],
                source_url=row.get("source_url"),
                review_status=KnowledgeReviewStatus(row["review_status"]),
            )
            for _, row in scored[:limit]
        ]

        norm_q = normalize_tamil_text(query)
        is_high_risk = intent == "pest_or_disease" or any(
            kw in norm_q for kw in _HIGH_RISK_KEYWORDS
        )
        is_live_data_query = intent == "weather_or_market"

        recommend_referral = is_high_risk or (
            not citations and intent not in ("crop_identification",)
        )
        safety_note: str | None = None
        if is_high_risk:
            safety_note = (
                "Chemical dosage or plant disease diagnosis requires confirmation from an "
                "Agricultural Expert or local extension officer."
            )
        elif is_live_data_query:
            safety_note = (
                "Live weather forecasts, daily market prices, and changing government scheme "
                "deadlines are not fabricated; check official Tamil Nadu portals or ask an Expert."
            )

        return citations, recommend_referral, safety_note
