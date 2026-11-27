# EduBot — chat orchestration (Python)
#
# Pipeline: detect/resolve language → RAG retrieve → build grounded prompt + website/course context + history
# → route to Inception Labs or Ollama (sync or streaming) → clean fallback.

import json
from pathlib import Path

from .inception import (
    generate_completion,
    get_inception_config,
    is_inception_configured,
    stream_completion,
)
from .ollama_client import (
    generate_ollama_completion,
    list_ollama_models,
    stream_ollama_completion,
)
from .rag import detect_language, retrieve

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
FAQ_PATH = DATA_DIR / "faq-sample.json"
PLATFORM_KB_PATH = DATA_DIR / "platform-kb.json"
COURSES_KB_PATH = DATA_DIR / "courses-kb.json"

_faq: list[dict] | None = None
_platform_kb: list[dict] | None = None
_courses_kb: list[dict] | None = None

_LANGUAGE_NAMES = {
    "en": "English",
    "hi": "Hindi",
    "te": "Telugu",
    "ta": "Tamil",
    "bn": "Bengali",
    "kn": "Kannada",
    "ml": "Malayalam",
    "mr": "Marathi",
    "gu": "Gujarati",
    "pa": "Punjabi",
    "ur": "Urdu",
    "es": "Spanish",
    "fr": "French",
    "de": "German",
}


# ==========================================
# KNOWLEDGE BASE LOADING
# ==========================================

def _load_json_list(path: Path) -> list[dict]:
    if not path.is_file():
        return []
    return json.loads(path.read_text(encoding="utf-8"))


def load_faq(faq_path: Path = FAQ_PATH) -> list[dict]:
    global _faq
    if faq_path == FAQ_PATH and _faq is not None:
        return _faq
    loaded = _load_json_list(faq_path)
    if faq_path == FAQ_PATH:
        _faq = loaded
    return loaded


def load_platform_kb(kb_path: Path = PLATFORM_KB_PATH) -> list[dict]:
    global _platform_kb
    if kb_path == PLATFORM_KB_PATH and _platform_kb is not None:
        return _platform_kb
    loaded = _load_json_list(kb_path)
    if kb_path == PLATFORM_KB_PATH:
        _platform_kb = loaded
    return loaded


def load_courses_kb(kb_path: Path = COURSES_KB_PATH) -> list[dict]:
    global _courses_kb
    if kb_path == COURSES_KB_PATH and _courses_kb is not None:
        return _courses_kb
    loaded = _load_json_list(kb_path)
    if kb_path == COURSES_KB_PATH:
        _courses_kb = loaded
    return loaded


def load_knowledge_base() -> list[dict]:
    return load_faq() + load_platform_kb() + load_courses_kb()


# ==========================================
# LANGUAGE & CONTEXT FORMATTING
# ==========================================

def _resolve_language(message: str, preferred_language: str | None = None) -> str:
    detected = detect_language(message)
    if detected != "en":
        return detected
    if preferred_language:
        normalized = preferred_language.strip().lower()
        if normalized in _LANGUAGE_NAMES:
            return normalized
    return "en"


def _format_website_context(website_context: dict | None) -> str:
    if not isinstance(website_context, dict) or not website_context:
        return ""

    parts: list[str] = []
    name = website_context.get("name") or "EduBot — Multilingual Admission & Technical Education Portal"
    description = website_context.get("description") or ""
    parts.append(f"Platform: {name}")
    if description:
        parts.append(f"Overview: {description}")

    pages = website_context.get("pages")
    if isinstance(pages, list) and pages:
        page_lines = [
            f"- {p.get('name', '')} ({p.get('route', '')}): {p.get('summary', '')}"
            for p in pages
            if isinstance(p, dict)
        ]
        if page_lines:
            parts.append("Website Pages:\n" + "\n".join(page_lines))

    reg_guide = website_context.get("registrationGuide")
    if isinstance(reg_guide, list) and reg_guide:
        steps = [f"{idx + 1}. {step}" for idx, step in enumerate(reg_guide) if step]
        if steps:
            parts.append("How to Register for Courses on the Website:\n" + "\n".join(steps))
    elif isinstance(reg_guide, str) and reg_guide.strip():
        parts.append(f"How to Register for Courses on the Website:\n{reg_guide.strip()}")

    student = website_context.get("student")
    if isinstance(student, dict) and student:
        student_name = student.get("name", "")
        track = student.get("learningTrack", "")
        lang = student.get("preferredLanguage", "")
        parts.append(
            f"Current Student: {student_name} | Track: {track} | UI Language: {lang}".strip()
        )

    return "\n\n".join(parts)


def _format_course_context(course_context: dict | None) -> str:
    if not isinstance(course_context, dict) or not course_context:
        return ""

    parts: list[str] = []

    active_course = course_context.get("activeCourse")
    if isinstance(active_course, dict) and active_course.get("title"):
        lines = [
            f"Active Focused Course: {active_course.get('title')} ({active_course.get('code', '')})",
            f"Category: {active_course.get('category', '')} | Difficulty: {active_course.get('difficulty', '')} | Duration: {active_course.get('duration', '')}",
            f"Registration Status: {'Registered / Enrolled' if active_course.get('isEnrolled') else 'Not Registered Yet'} | Progress: {active_course.get('progress', 0)}%",
            f"Languages: {', '.join(active_course.get('languages', []))}",
            f"Description: {active_course.get('description', '')}",
        ]
        concepts = active_course.get("concepts")
        if isinstance(concepts, list) and concepts:
            concept_lines = [
                f"  - {c.get('title', '')} ({c.get('duration', '')})"
                f"{' [Completed]' if c.get('completed') else ''}: {c.get('summary', '')}"
                for c in concepts
                if isinstance(c, dict)
            ]
            if concept_lines:
                lines.append("Course Concepts / Syllabus:\n" + "\n".join(concept_lines))
        parts.append("\n".join(lines))

    active_concept = course_context.get("activeConcept")
    if isinstance(active_concept, dict) and active_concept.get("title"):
        c_lines = [
            f"Active Focused Concept: {active_concept.get('title')} ({active_concept.get('duration', '')})",
            f"Summary: {active_concept.get('summary', '')}",
        ]
        key_points = active_concept.get("keyPoints")
        if isinstance(key_points, list) and key_points:
            c_lines.append("Key Points: " + "; ".join(str(kp) for kp in key_points))
        parts.append("\n".join(c_lines))

    enrolled = course_context.get("enrolledCourses")
    if isinstance(enrolled, list):
        if enrolled:
            enrolled_names = [
                f"{c.get('title', '')} ({c.get('progress', 0)}% complete)"
                for c in enrolled
                if isinstance(c, dict)
            ]
            parts.append("Student's Enrolled Courses: " + ", ".join(enrolled_names))
        else:
            parts.append("Student's Enrolled Courses: None yet.")

    catalog = course_context.get("availableCourses")
    if isinstance(catalog, list) and catalog:
        catalog_lines = []
        for c in catalog:
            if not isinstance(c, dict):
                continue
            status = "Enrolled" if c.get("isEnrolled") else "Available"
            concept_titles = ", ".join(
                str(con.get("title", ""))
                for con in (c.get("concepts") or [])
                if isinstance(con, dict)
            )
            catalog_lines.append(
                f"- [{c.get('code', c.get('id', ''))}] {c.get('title', '')} | "
                f"{c.get('category', '')} | {c.get('difficulty', '')} | {c.get('duration', '')} | "
                f"Status: {status}"
                + (f" | Concepts: {concept_titles}" if concept_titles else "")
            )
        if catalog_lines:
            parts.append(f"Full Website Course Catalog ({len(catalog_lines)} courses):\n" + "\n".join(catalog_lines))

    return "\n\n".join(parts)


# ==========================================
# PROMPT CONSTRUCTION
# ==========================================

def _build_system_prompt(
    docs: list[dict],
    language: str,
    course_context: dict | None = None,
    website_context: dict | None = None,
) -> str:
    target_lang = _LANGUAGE_NAMES.get(language, "English")
    base_rules = (
        "You are Kaizen, the official Multilingual Admission-Assistance & Technical Education AI Assistant "
        "for EduBot (AIML-10: Multilingual Admission-Assistance Chatbot for Technical Education).\n"
        f"Language policy: Default response language is {target_lang}. However, if the user explicitly asks for "
        "a specific language in their message (for example 'in Kannada', 'in Marathi', 'in French', 'తెలుగులో') "
        "or writes in any language/script, ALWAYS respond accurately in that requested or user language.\n"
        "Maintain continuity across prior turns in this conversation.\n"
        "Subject & Course Tutoring: You have full expertise across all 20 technical education courses in the catalog "
        "(Algorithms & DSA, Database Systems, AI & Machine Learning, Cloud & DevOps, Operating Systems, Computer Networks, "
        "Computer Architecture, Compilers, Cybersecurity, Full-Stack Web, Embedded IoT, and Engineering Math). "
        "Answer ANY question about these technical subjects, concepts, formulas, or code examples clearly and thoroughly "
        "in the student's language, keeping technical terms clear.\n"
        "Website & Registration Guidance: Use the Website & Registration Context when answering how to use the portal "
        "or how to register/enroll for courses.\n"
        "Admission Grounding Policy: Never fabricate official admission fees, cut-offs, dates, or government admission rules. "
        "If an official admission policy detail is not covered in the retrieved admission documents, state that clearly "
        "and advise the student to contact the official admission helpdesk."
    )

    sections: list[str] = [base_rules]

    website_block = _format_website_context(website_context)
    if website_block:
        sections.append("=== WEBSITE & REGISTRATION CONTEXT ===\n" + website_block)

    course_block = _format_course_context(course_context)
    if course_block:
        sections.append("=== COURSES & CONCEPTS CONTEXT ===\n" + course_block)

    if docs:
        context_lines = [
            f"[{doc['id']}] ({doc['language']}) Q: {doc['question']}\nA: {doc['answer']}"
            for doc in docs
        ]
        sections.append(
            "=== RETRIEVED KNOWLEDGE BASE DOCUMENTS ===\n"
            "Cite source IDs such as [faq-001], [reg-001], or [course-sys-os] when relevant:\n\n"
            + "\n\n".join(context_lines)
        )
    elif not website_block and not course_block:
        sections.append(
            "No official FAQ document matched this query. Do not guess admission policy details; "
            "if it is an admission policy question, politely explain that it is not in the current knowledge base "
            "and recommend checking the official admission brochure or helpdesk."
        )

    return "\n\n".join(sections)


def _build_messages(
    message: str,
    docs: list[dict],
    language: str,
    history: list[dict] | None = None,
    course_context: dict | None = None,
    website_context: dict | None = None,
) -> list[dict]:
    messages: list[dict] = [
        {
            "role": "system",
            "content": _build_system_prompt(
                docs,
                language,
                course_context=course_context,
                website_context=website_context,
            ),
        }
    ]

    if history:
        for item in history[-16:]:
            role = item.get("role")
            content = item.get("content", "")
            if role in ("user", "assistant") and content:
                messages.append({"role": role, "content": content})

    messages.append({"role": "user", "content": message})
    return messages


# ==========================================
# PROVIDER RESOLUTION
# ==========================================

def _resolve_provider(provider: str | None) -> str:
    normalized = (provider or "auto").strip().lower()
    if normalized in ("inception", "ollama"):
        return normalized

    # Auto mode: prefer configured Inception, else local Ollama if models exist.
    if is_inception_configured():
        return "inception"
    ollama_info = list_ollama_models()
    if ollama_info["available"] and ollama_info["models"]:
        return "ollama"
    return "inception"


# ==========================================
# CHAT ORCHESTRATION (SYNC & STREAM)
# ==========================================

def handle_chat(
    message: str,
    history: list[dict] | None = None,
    faq: list[dict] | None = None,
    provider: str = "auto",
    model: str | None = None,
    language: str | None = None,
    course_context: dict | None = None,
    website_context: dict | None = None,
) -> dict:
    resolved_language = _resolve_language(message, preferred_language=language)
    corpus = faq if faq is not None else load_knowledge_base()
    docs = retrieve(message, corpus, top_k=3)
    sources = [d["id"] for d in docs]

    selected_provider = _resolve_provider(provider)
    messages = _build_messages(
        message,
        docs,
        resolved_language,
        history=history,
        course_context=course_context,
        website_context=website_context,
    )

    if selected_provider == "ollama":
        generated = generate_ollama_completion(messages, model=model, language=resolved_language)
    else:
        generated = generate_completion(messages, language=resolved_language, model=model)

    if generated["mode"] == "live" and generated["text"]:
        return {
            "reply": generated["text"],
            "sources": sources,
            "grounded": bool(docs or course_context or website_context),
            "language": resolved_language,
            "provider": selected_provider,
            "model": generated["model"],
            "mode": "live",
        }

    # If live generation is offline or failed, return the best grounded KB hit when available.
    if docs:
        best = docs[0]
        fallback_model = (
            generated.get("model")
            or ((model or "").strip() if selected_provider == "ollama" else get_inception_config()["model"])
        )
        return {
            "reply": best["answer"],
            "sources": sources,
            "grounded": True,
            "language": best["language"],
            "provider": selected_provider,
            "model": fallback_model,
            "mode": "rag-fallback" if generated["mode"] == "offline" else "rag-error-fallback",
            "warning": generated.get("error"),
        }

    # No KB match and no live LLM response available.
    fallback_text = generated["text"] or (
        f"Sorry, I could not find this in the official admission FAQ, and {selected_provider} "
        f"returned an error ({generated.get('error', 'unavailable')}). "
        "Please contact the admission helpdesk."
    )
    return {
        "reply": fallback_text,
        "sources": [],
        "grounded": False,
        "language": resolved_language,
        "provider": selected_provider,
        "model": generated.get("model") or (model or ""),
        "mode": generated["mode"],
        "warning": generated.get("error"),
    }


def stream_chat(
    message: str,
    history: list[dict] | None = None,
    faq: list[dict] | None = None,
    provider: str = "auto",
    model: str | None = None,
    language: str | None = None,
    course_context: dict | None = None,
    website_context: dict | None = None,
):
    resolved_language = _resolve_language(message, preferred_language=language)
    corpus = faq if faq is not None else load_knowledge_base()
    docs = retrieve(message, corpus, top_k=3)
    sources = [d["id"] for d in docs]

    selected_provider = _resolve_provider(provider)
    messages = _build_messages(
        message,
        docs,
        resolved_language,
        history=history,
        course_context=course_context,
        website_context=website_context,
    )

    yield {
        "type": "meta",
        "sources": sources,
        "grounded": bool(docs or course_context or website_context),
        "language": resolved_language,
        "provider": selected_provider,
        "model": (model or "").strip(),
    }

    if selected_provider == "ollama":
        events = stream_ollama_completion(messages, model=model, language=resolved_language)
    else:
        events = stream_completion(messages, language=resolved_language, model=model)

    chunks: list[str] = []
    final_model = (model or "").strip()

    for event in events:
        event_type = event.get("type")
        if event.get("model"):
            final_model = event["model"]

        if event_type == "delta":
            delta = event.get("delta", "")
            if delta:
                chunks.append(delta)
                yield {"type": "delta", "delta": delta, "model": final_model}
        elif event_type == "done":
            reply_text = "".join(chunks).strip()
            yield {
                "type": "done",
                "reply": reply_text,
                "sources": sources,
                "grounded": bool(docs or course_context or website_context),
                "language": resolved_language,
                "provider": selected_provider,
                "model": final_model,
                "mode": "live",
            }
            return
        elif event_type in ("offline", "error"):
            # If tokens were already streamed before an error, finish cleanly with what was received.
            if chunks:
                reply_text = "".join(chunks).strip()
                yield {
                    "type": "done",
                    "reply": reply_text,
                    "sources": sources,
                    "grounded": bool(docs or course_context or website_context),
                    "language": resolved_language,
                    "provider": selected_provider,
                    "model": final_model,
                    "mode": "live",
                    "warning": event.get("error"),
                }
                return

            if docs:
                best = docs[0]
                fallback_model = final_model or (
                    get_inception_config()["model"] if selected_provider == "inception" else ""
                )
                yield {"type": "delta", "delta": best["answer"], "model": fallback_model}
                yield {
                    "type": "done",
                    "reply": best["answer"],
                    "sources": sources,
                    "grounded": True,
                    "language": best["language"],
                    "provider": selected_provider,
                    "model": fallback_model,
                    "mode": "rag-fallback" if event_type == "offline" else "rag-error-fallback",
                    "warning": event.get("error"),
                }
                return

            fallback_text = event.get("text") or (
                f"Sorry, I could not find this in the official admission FAQ, and {selected_provider} "
                f"returned an error ({event.get('error', 'unavailable')}). "
                "Please contact the admission helpdesk."
            )
            yield {"type": "delta", "delta": fallback_text, "model": final_model}
            yield {
                "type": "done",
                "reply": fallback_text,
                "sources": [],
                "grounded": False,
                "language": resolved_language,
                "provider": selected_provider,
                "model": final_model,
                "mode": event_type,
                "warning": event.get("error"),
            }
            return
