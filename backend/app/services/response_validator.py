from app.schemas.assistant import AIProviderStatus, KnowledgeCitation, ProductIdentifyResponse


class ResponseValidator:
    """Validates AI responses and builds honest grounded fallback answers when AI is unavailable."""

    @staticmethod
    def sanitize_ai_text(raw_text: str | None) -> str | None:
        if not raw_text:
            return None
        cleaned = raw_text.strip()
        return cleaned if len(cleaned) >= 4 else None

    @staticmethod
    def build_fallback_response(
        *,
        response_language: str,
        identification: ProductIdentifyResponse,
        knowledge_citations: list[KnowledgeCitation],
        recommend_expert_referral: bool,
        safety_note: str | None,
        provider_status: AIProviderStatus,
    ) -> str:
        is_ta = response_language == "ta"
        parts: list[str] = []

        if identification.candidates:
            top = identification.candidates[0]
            prod_label = (
                f"{top.product.standard_name_ta} ({top.product.standard_name_en})"
                if is_ta
                else f"{top.product.standard_name_en} ({top.product.standard_name_ta})"
            )
            if identification.match_status == "verified":
                parts.append(
                    f"அடையாளம் காணப்பட்ட பயிர்: {prod_label}."
                    if is_ta
                    else f"Identified standardized crop: {prod_label}."
                )
            elif identification.match_status == "pending_verification":
                parts.append(
                    f"பொருந்திய பயிர்: {prod_label}. குறிப்பு: நீங்கள் குறிப்பிட்ட வட்டாரச் சொல் இன்னும் வல்லுநர் சரிபார்ப்பு நிலுவையில் (Pending) உள்ளது."
                    if is_ta
                    else f"Candidate product match: {prod_label}. Note: this regional expression is still Pending expert verification."
                )
            elif identification.match_status == "ambiguous":
                parts.append(
                    identification.clarification_prompt_ta
                    if is_ta and identification.clarification_prompt_ta
                    else identification.clarification_prompt_en or ""
                )
        else:
            parts.append(
                identification.clarification_prompt_ta
                if is_ta and identification.clarification_prompt_ta
                else identification.clarification_prompt_en or ""
            )

        if knowledge_citations:
            top_k = knowledge_citations[0]
            parts.append(
                f"{top_k.title_ta}: {top_k.content_ta} (ஆதாரம்: {top_k.source_name})"
                if is_ta
                else f"{top_k.title_en}: {top_k.content_en} (Source: {top_k.source_name})"
            )
        else:
            parts.append(
                "இந்தக் கேள்விக்கான சரிபார்க்கப்பட்ட வேளாண் வழிகாட்டுதல் தற்போது தரவுத்தளத்தில் இல்லை; கற்பனையான தகவல்கள் வழங்கப்படாது."
                if is_ta
                else "Verified agricultural guidance for this specific question is not yet available in our knowledge base."
            )

        if recommend_expert_referral or safety_note:
            parts.append(
                "பாதுகாப்பான கள ஆலோசனைக்கு வேளாண் வல்லுநர் பரிந்துரையைப் பயன்படுத்தவும்."
                if is_ta
                else "Please escalate this query to an Agricultural Expert for field-safe guidance."
            )

        if provider_status == "not_configured":
            parts.append(
                "(குறிப்பு: OpenRouter AI சேவை இன்னும் கட்டமைக்கப்படாததால் சரிபார்க்கப்பட்ட தரவுத்தளத் தகவல் மட்டும் காட்டப்படுகிறது.)"
                if is_ta
                else "(Note: OpenRouter AI key is not configured on the backend; showing verified database guidance only.)"
            )
        elif provider_status in ("unavailable", "fallback_after_error"):
            parts.append(
                "(குறிப்பு: AI சேவை தற்காலிகமாக கிடைக்காததால் சரிபார்க்கப்பட்ட தரவுத்தளத் தகவல் மட்டும் காட்டப்படுகிறது.)"
                if is_ta
                else "(Note: OpenRouter AI is temporarily unavailable; showing database-grounded response only.)"
            )

        return " ".join(p for p in parts if p).strip()
