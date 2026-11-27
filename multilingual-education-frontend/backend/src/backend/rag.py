# EduBot — RAG retrieval (Python)
#
# Keyword-scoring retrieval over the source corpus with multi-script language
# detection and punctuation-tolerant tokenization.

import re

_WORD_RE = re.compile(
    r"[a-z0-9"
    r"\u0900-\u097F"  # Devanagari (Hindi / Marathi)
    r"\u0980-\u09FF"  # Bengali
    r"\u0A00-\u0A7F"  # Gurmukhi (Punjabi)
    r"\u0A80-\u0AFF"  # Gujarati
    r"\u0B80-\u0BFF"  # Tamil
    r"\u0C00-\u0C7F"  # Telugu
    r"\u0C80-\u0CFF"  # Kannada
    r"\u0D00-\u0D7F"  # Malayalam
    r"\u0600-\u06FF"  # Arabic / Urdu
    r"]+"
)

_SCRIPT_PATTERNS = [
    ("hi", re.compile(r"[\u0900-\u097F]")),
    ("te", re.compile(r"[\u0C00-\u0C7F]")),
    ("ta", re.compile(r"[\u0B80-\u0BFF]")),
    ("bn", re.compile(r"[\u0980-\u09FF]")),
    ("kn", re.compile(r"[\u0C80-\u0CFF]")),
    ("ml", re.compile(r"[\u0D00-\u0D7F]")),
    ("gu", re.compile(r"[\u0A80-\u0AFF]")),
    ("pa", re.compile(r"[\u0A00-\u0A7F]")),
    ("ur", re.compile(r"[\u0600-\u06FF]")),
]

_STOPWORDS = frozenset({
    "a", "an", "and", "are", "as", "at", "be", "by", "can", "do", "does",
    "for", "from", "how", "i", "in", "is", "it", "me", "my", "of", "on",
    "or", "please", "tell", "the", "to", "what", "when", "where", "which",
    "who", "why", "will", "with", "work", "you", "your",
})


# ==========================================
# LANGUAGE DETECTION
# ==========================================

def detect_language(text: str) -> str:
    # Detect Indic/Arabic scripts or default to English.
    for lang_code, pattern in _SCRIPT_PATTERNS:
        if pattern.search(text):
            return lang_code
    return "en"


# ==========================================
# TOKENIZATION & SCORING
# ==========================================

def tokenize(text: str) -> set[str]:
    lowered = text.lower()
    raw_tokens = set(_WORD_RE.findall(lowered))

    # Collapse dots inside abbreviations such as "b.tech" -> "btech".
    collapsed = re.sub(r"(?<=[a-z0-9])\.(?=[a-z0-9])", "", lowered)
    collapsed_tokens = set(_WORD_RE.findall(collapsed))

    tokens = (raw_tokens | collapsed_tokens) - _STOPWORDS
    return tokens


def _doc_tokens(doc: dict) -> set[str]:
    keywords_text = " ".join(doc.get("keywords", []))
    question_text = doc.get("question", "")
    return tokenize(keywords_text) | tokenize(question_text)


def _score(query_tokens: set[str], doc: dict) -> float:
    if not query_tokens:
        return 0.0
    doc_tokens = _doc_tokens(doc)
    if not doc_tokens:
        return 0.0
    hits = len(query_tokens & doc_tokens)
    if hits == 0:
        return 0.0
    return hits / len(doc_tokens)


def _score_key(item: tuple[dict, float]) -> float:
    return item[1]


# ==========================================
# RETRIEVAL
# ==========================================

def retrieve(query: str, faq: list[dict], top_k: int = 3) -> list[dict]:
    query_tokens = tokenize(query)
    if not query_tokens:
        return []

    query_lang = detect_language(query)
    scored: list[tuple[dict, float]] = []

    for doc in faq:
        score = _score(query_tokens, doc)
        if score <= 0:
            continue
        # Slightly prefer documents matching the query's detected language.
        if doc.get("language", "en") == query_lang:
            score += 0.05
        scored.append((doc, score))

    scored.sort(key=_score_key, reverse=True)

    return [
        {
            "id": doc["id"],
            "question": doc["question"],
            "answer": doc["answer"],
            "language": doc.get("language", "en"),
            "score": round(score, 3),
        }
        for doc, score in scored[:top_k]
    ]
