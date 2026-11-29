from app.services.context_service import GroundedContext


class PromptService:
    """Builds grounded system and user messages for OpenRouter inference."""

    @staticmethod
    def build_messages(context: GroundedContext) -> list[dict[str, str]]:
        target_lang_label = (
            "Simple, warm, farmer-friendly Tamil (தமிழ்)"
            if context.response_language == "ta"
            else "Clear, simple farmer-friendly English"
        )

        system_prompt = (
            "You are VATTARAM AgriVoice, an agricultural vocabulary and farming "
            "assistance assistant for farmers in Tamil Nadu.\n"
            "STRICT RULES:\n"
            "1. Understand formal Tamil, colloquial Tamil, and regional agricultural terms.\n"
            f"2. Respond exclusively in {target_lang_label}.\n"
            "3. Treat the provided Supabase vocabulary match results as authoritative:\n"
            "   - If match_status is 'verified', confirm the standardized crop and verified names.\n"
            "   - If match_status is 'pending_verification', explicitly tell the farmer the regional term "
            "is a community/seed candidate awaiting expert verification (NEVER claim it is verified).\n"
            "   - If match_status is 'ambiguous' or 'unknown', ask the farmer to clarify and suggest "
            "contributing the local term.\n"
            "4. NEVER invent district associations for any regional expression.\n"
            "5. ONLY rely on the provided published agricultural knowledge records for farming guidance. "
            "If no published knowledge record covers the question, clearly state that verified guidance "
            "is unavailable in the database rather than fabricating agricultural facts.\n"
            "6. NEVER fabricate live weather forecasts, market prices, government scheme deadlines, "
            "or chemical pesticide/fertilizer dosages. Recommend consulting an Agricultural Expert.\n"
            "7. Keep answers concise (3-5 short sentences) and easy for a farmer to read."
        )

        vocab_lines: list[str] = [
            f"match_status: {context.identification.match_status}",
            f"intent: {context.identification.intent}",
        ]
        for cand in context.identification.candidates[:3]:
            expr_summary = ", ".join(
                f"{e.expression} [{e.verification_status.value}, district={'unassigned' if not e.district_id else e.district_id}]"
                for e in cand.matched_expressions
            )
            vocab_lines.append(
                f"- Product: {cand.product.standard_name_ta} ({cand.product.standard_name_en}) | "
                f"Matched: {expr_summary or 'standardized name'} | "
                f"Verified alternatives: {', '.join(cand.verified_alternatives) or 'none'} | "
                f"Pending alternatives: {', '.join(cand.pending_alternatives) or 'none'}"
            )
        if not context.identification.candidates:
            vocab_lines.append("- No matching crop found in Supabase vocabulary.")

        knowledge_lines: list[str] = []
        for k in context.knowledge_citations:
            text = k.content_ta if context.response_language == "ta" else k.content_en
            title = k.title_ta if context.response_language == "ta" else k.title_en
            knowledge_lines.append(
                f"- [{k.category.value}] {title} (Source: {k.source_name}): {text}"
            )
        if not knowledge_lines:
            knowledge_lines.append(
                "- No published knowledge record matched this specific query."
            )

        history_lines = [
            f"{turn['sender'].upper()}: {turn['text']}"
            for turn in context.recent_turns
        ]

        user_sections = [
            f"Selected District: {context.district_name or 'Not specified'}",
            f"Farmer Question: {context.farmer_query}",
            "",
            "Supabase Vocabulary Match Results:",
            *vocab_lines,
            "",
            "Published Agricultural Knowledge Records:",
            *knowledge_lines,
        ]
        if context.safety_note:
            user_sections.extend(["", f"Safety Policy Note: {context.safety_note}"])
        if history_lines:
            user_sections.extend(["", "Recent Consented Conversation:", *history_lines])

        return [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": "\n".join(user_sections)},
        ]
