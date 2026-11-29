from difflib import SequenceMatcher
import re
import unicodedata

_MULTI_SPACE_RE = re.compile(r"\s+")
_PUNCTUATION_STRIP_RE = re.compile(r"[^\w\s\u0B80-\u0BFF]", re.UNICODE)
_TAMIL_CHAR_RE = re.compile(r"[\u0B80-\u0BFF]")

# Common Tamil colloquial and formal case suffixes stripped as secondary search stems
_TAMIL_CASE_SUFFIXES = (
    "களுக்காக",
    "களுக்கு",
    "களில்",
    "களை",
    "க்காக",
    "க்கு",
    "உக்கு",
    "இல்",
    "லிருந்து",
    "உடன்",
    "ஆல்",
    "கள்",
    "லை",
    "யை",
    "ல",
)


def normalize_tamil_text(text: str) -> str:
    """
    Normalize Tamil and English agricultural expressions using Unicode NFC,
    punctuation cleanup, whitespace collapse, and lowercase folding.
    """
    if not text:
        return ""
    nfc = unicodedata.normalize("NFC", text).strip()
    cleaned = _PUNCTUATION_STRIP_RE.sub(" ", nfc)
    collapsed = _MULTI_SPACE_RE.sub(" ", cleaned).strip()
    return collapsed.lower()


def extract_candidate_tokens(text: str) -> list[str]:
    """Extract normalized tokens plus suffix-stripped Tamil stems for colloquial matching."""
    normalized = normalize_tamil_text(text)
    if not normalized:
        return []

    tokens: list[str] = []
    seen: set[str] = set()

    def _add(val: str) -> None:
        if val and len(val) >= 2 and val not in seen:
            seen.add(val)
            tokens.append(val)

    _add(normalized)
    for word in normalized.split(" "):
        _add(word)
        for suffix in _TAMIL_CASE_SUFFIXES:
            if word.endswith(suffix) and len(word) - len(suffix) >= 3:
                stem = word[: -len(suffix)]
                _add(stem)
                if stem.endswith("்") is False and len(stem) >= 3:
                    # Handle Tamil consonant doubling or medial vowel drop before 'க்கு'/'இல்'
                    if stem.endswith("ு"):
                        _add(stem[:-1])
                    if stem.endswith(("ை", "ா")) is False:
                        _add(stem + "ை")
    return tokens


def detect_query_language(text: str) -> str:
    """Return 'ta' when Tamil script characters are present, otherwise 'en'."""
    return "ta" if _TAMIL_CHAR_RE.search(text or "") else "en"


def compute_text_similarity(a: str, b: str) -> float:
    """Compute normalized similarity score between two expressions in [0.0, 1.0]."""
    na = normalize_tamil_text(a)
    nb = normalize_tamil_text(b)
    if not na or not nb:
        return 0.0
    if na == nb:
        return 1.0
    if na in nb or nb in na:
        shorter = min(len(na), len(nb))
        longer = max(len(na), len(nb))
        return round(0.78 + 0.18 * (shorter / longer), 3)
    return round(SequenceMatcher(None, na, nb).ratio(), 3)
