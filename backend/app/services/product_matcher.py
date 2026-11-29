from typing import Any

from app.database.repositories.base import DatabaseRepository
from app.models.enums import VerificationStatus
from app.schemas.assistant import (
    FarmerIntent,
    MatchedExpressionDetail,
    MatchStatus,
    ProductIdentifyCandidate,
    ProductIdentifyResponse,
)
from app.schemas.product import ProductResponse
from app.utils.tamil_normalizer import (
    compute_text_similarity,
    detect_query_language,
    extract_candidate_tokens,
    normalize_tamil_text,
)

_IRRIGATION_KEYWORDS = (
    "தண்ணீர்",
    "தண்ணி",
    "நீர்",
    "பாசனம்",
    "irrigat",
    "water",
    "moisture",
)
_PEST_DISEASE_KEYWORDS = (
    "பூச்சி",
    "புழு",
    "நோய்",
    "புள்ளி",
    "மருந்து",
    "அழுகல்",
    "pest",
    "insect",
    "disease",
    "fungus",
    "blight",
    "pesticide",
    "spray",
)
_WEATHER_MARKET_KEYWORDS = (
    "வானிலை",
    "மழை",
    "விலை",
    "சந்தை",
    "திட்டம்",
    "மானியம்",
    "weather",
    "rain",
    "market",
    "price",
    "scheme",
    "subsidy",
)
_CULTIVATION_KEYWORDS = (
    "சாகுபடி",
    "விதை",
    "உரம்",
    "மண்",
    "அறுவடை",
    "பயிர்",
    "cultivat",
    "seed",
    "soil",
    "fertilizer",
    "harvest",
    "sow",
)
_IDENTIFY_KEYWORDS = (
    "என்றால்",
    "பெயர்",
    "என்ன பயிர்",
    "எந்தப் பயிர்",
    "எந்த பயிர்",
    "meaning",
    "identify",
    "what is",
)


def classify_farmer_intent(query: str) -> FarmerIntent:
    """Classify agricultural intent from Tamil or English farmer query."""
    norm = normalize_tamil_text(query)
    if any(kw in norm for kw in _PEST_DISEASE_KEYWORDS):
        return "pest_or_disease"
    if any(kw in norm for kw in _IRRIGATION_KEYWORDS):
        return "irrigation"
    if any(kw in norm for kw in _WEATHER_MARKET_KEYWORDS):
        return "weather_or_market"
    if any(kw in norm for kw in _IDENTIFY_KEYWORDS):
        return "crop_identification"
    if any(kw in norm for kw in _CULTIVATION_KEYWORDS):
        return "cultivation_guidance"
    return "general_agri_query"


class ProductMatcherService:
    """
    Matches Tamil, colloquial, and English expressions against Supabase products
    and regional_names while preserving honest verification and district status.
    """

    def __init__(self, repo: DatabaseRepository) -> None:
        self._repo = repo

    def identify(
        self, query: str, district_id: str | None = None
    ) -> ProductIdentifyResponse:
        normalized_query = normalize_tamil_text(query)
        tokens = extract_candidate_tokens(query)
        detected_language = detect_query_language(query)
        intent = classify_farmer_intent(query)

        if not normalized_query:
            return ProductIdentifyResponse(
                query=query,
                normalized_query="",
                detected_language="ta" if detected_language == "ta" else "en",
                intent=intent,
                match_status="unknown",
                clarification_needed=True,
                clarification_prompt_ta="தயவுசெய்து பயிர் பெயர் அல்லது வட்டாரச் சொல்லை உள்ளிடவும்.",
                clarification_prompt_en="Please enter a crop name or regional expression to identify.",
                offer_contribution=False,
                candidates=[],
            )

        products = self._repo.list_products(active_only=True)
        all_names = self._repo.list_regional_names(include_unverified=True)

        names_by_product: dict[str, list[dict[str, Any]]] = {}
        for row in all_names:
            names_by_product.setdefault(str(row["product_id"]), []).append(row)

        candidates_with_scores: list[tuple[float, ProductIdentifyCandidate]] = []

        for prod in products:
            prod_id = str(prod["id"])
            prod_names = names_by_product.get(prod_id, [])

            matched_details: list[MatchedExpressionDetail] = []
            best_score = 0.0
            reason_parts: list[str] = []

            # 1. Check regional_names entries for this product
            for rn in prod_names:
                rn_district = rn.get("district_id")
                # Never penalize unassigned (NULL) records; only down-rank mismatched verified districts
                district_penalty = (
                    0.08
                    if district_id and rn_district and rn_district != district_id
                    else 0.0
                )

                rn_norm = rn.get("normalized_expression") or normalize_tamil_text(
                    rn.get("expression", "")
                )
                score = 0.0
                for tok in tokens:
                    if tok == rn_norm:
                        score = max(score, 1.0)
                    elif rn_norm in tok or tok in rn_norm:
                        if len(rn_norm) >= 3 and len(tok) >= 3:
                            score = max(score, 0.9)
                    else:
                        sim = compute_text_similarity(tok, rn_norm)
                        if sim >= 0.78:
                            score = max(score, sim)

                final_score = max(0.0, round(score - district_penalty, 3))
                if final_score >= 0.75:
                    best_score = max(best_score, final_score)
                    matched_details.append(
                        MatchedExpressionDetail(
                            id=str(rn["id"]),
                            expression=str(rn["expression"]),
                            language=rn.get("language", "ta"),
                            expression_type=rn.get("expression_type", "regional"),
                            verification_status=VerificationStatus(
                                rn.get("verification_status", "pending")
                            ),
                            district_id=rn_district,
                            is_seed_data=bool(rn.get("is_seed_data", False)),
                            match_score=final_score,
                        )
                    )
                    reason_parts.append(
                        f"Matched expression '{rn['expression']}' ({rn.get('verification_status', 'pending')})"
                    )

            # 2. Check standardized English & Tamil product names
            std_ta = normalize_tamil_text(prod.get("standard_name_ta", ""))
            std_en = normalize_tamil_text(prod.get("standard_name_en", ""))
            for std_label, raw_std in (
                (std_ta, prod.get("standard_name_ta", "")),
                (std_en, prod.get("standard_name_en", "")),
            ):
                if not std_label:
                    continue
                std_score = 0.0
                for tok in tokens:
                    if tok == std_label:
                        std_score = max(std_score, 0.98)
                    elif std_label in tok or (len(tok) >= 4 and tok in std_label):
                        std_score = max(std_score, 0.88)
                    else:
                        sim = compute_text_similarity(tok, std_label)
                        if sim >= 0.82:
                            std_score = max(std_score, sim)
                if std_score >= 0.8:
                    best_score = max(best_score, std_score)
                    reason_parts.append(f"Matched standardized product name '{raw_std}'")

            if best_score < 0.75:
                continue

            matched_details.sort(key=lambda item: item.match_score, reverse=True)
            verified_alts = [
                rn["expression"]
                for rn in prod_names
                if rn.get("verification_status") == VerificationStatus.VERIFIED.value
            ]
            pending_alts = [
                rn["expression"]
                for rn in prod_names
                if rn.get("verification_status")
                in (
                    VerificationStatus.PENDING.value,
                    VerificationStatus.CLARIFICATION_REQUIRED.value,
                )
            ]

            confidence: str = (
                "high"
                if best_score >= 0.9
                else "medium"
                if best_score >= 0.8
                else "low"
            )
            candidate = ProductIdentifyCandidate(
                product=ProductResponse.model_validate(prod),
                matched_expressions=matched_details,
                verified_alternatives=verified_alts,
                pending_alternatives=pending_alts,
                match_reason="; ".join(dict.fromkeys(reason_parts)),
                confidence=confidence,  # type: ignore[arg-type]
            )
            candidates_with_scores.append((best_score, candidate))

        candidates_with_scores.sort(key=lambda pair: pair[0], reverse=True)
        candidates = [pair[1] for pair in candidates_with_scores]

        if not candidates:
            return ProductIdentifyResponse(
                query=query,
                normalized_query=normalized_query,
                detected_language="ta" if detected_language == "ta" else "en",
                intent=intent,
                match_status="unknown",
                clarification_needed=True,
                clarification_prompt_ta=(
                    f"'{query.strip()}' என்ற சொல்லுக்குப் பொருத்தமான பயிர் தரவுத்தளத்தில் கிடைக்கவில்லை. "
                    "நிலையான பயிர்ப் பெயரைக் கூறவும் அல்லது புதிய வட்டாரப் பெயராகப் பங்களிக்கவும்."
                ),
                clarification_prompt_en=(
                    f"No matching agricultural product was found for '{query.strip()}'. "
                    "Please clarify with another name or submit it as a new local vocabulary contribution."
                ),
                offer_contribution=True,
                candidates=[],
            )

        has_clarification_flag = any(
            expr.verification_status == VerificationStatus.CLARIFICATION_REQUIRED
            for cand in candidates
            for expr in cand.matched_expressions
        )
        has_verified_match = any(
            expr.verification_status == VerificationStatus.VERIFIED
            for expr in candidates[0].matched_expressions
        ) or (
            not candidates[0].matched_expressions
            and len(candidates) == 1
        )

        if len(candidates) > 1 or has_clarification_flag:
            match_status: MatchStatus = "ambiguous"
            clarification_needed = True
            names_ta = ", ".join(c.product.standard_name_ta for c in candidates[:3])
            names_en = ", ".join(c.product.standard_name_en for c in candidates[:3])
            prompt_ta = (
                f"உங்கள் கேள்வி ஒன்றுக்கு மேற்பட்ட பதிவுகளுடன் அல்லது விளக்கம் தேவைப்படும் சொல்லுடன் பொருந்துகிறது ({names_ta}). "
                "சரியான பயிரை உறுதி செய்யவும்."
            )
            prompt_en = (
                f"Your expression matched multiple candidates or requires clarification ({names_en}). "
                "Please confirm the intended product."
            )
        elif has_verified_match:
            match_status = "verified"
            clarification_needed = False
            prompt_ta = None
            prompt_en = None
        else:
            match_status = "pending_verification"
            clarification_needed = False
            prompt_ta = (
                "இந்த வட்டாரப் பெயர் இன்னும் வல்லுநர் சரிபார்ப்பு நிலுவையில் (Pending) உள்ளது; "
                "சரிபார்க்கப்பட்ட பெயராகக் கருதப்படவில்லை."
            )
            prompt_en = (
                "This regional expression is currently Pending expert verification and is not yet marked Verified."
            )

        return ProductIdentifyResponse(
            query=query,
            normalized_query=normalized_query,
            detected_language="ta" if detected_language == "ta" else "en",
            intent=intent,
            match_status=match_status,
            clarification_needed=clarification_needed,
            clarification_prompt_ta=prompt_ta,
            clarification_prompt_en=prompt_en,
            offer_contribution=False,
            candidates=candidates,
        )
