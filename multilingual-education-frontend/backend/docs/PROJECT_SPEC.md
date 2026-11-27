# Project Specification — EduBot (AIML-10 Multilingual Admission-Assistance Chatbot)

**Course:** KLEF B.Tech Capstone (AY 2026-27) · **Use-case:** `AIML-10`
**Specialization:** AI-Driven Language Technologies · **Impact:** Societal
**Source:** Smart India Hackathon — Department of Technical Education, Government of Rajasthan

---

## 1. Problem statement

Prospective students flood technical-education departments with repetitive admission
queries (eligibility, fee structure, seat allotment, required documents, timelines,
reservation policies, hostel/mess details). Departments cannot respond fast enough, and
candidates end up with inconsistent or untrustworthy information.

**Governing requirement:** A multilingual, AI-powered admission-assistance chatbot that
answers these queries accurately, consistently, and instantly — grounded in official
source documents and verifiable.

## 2. Stakeholders & needs

| Stakeholder | Need |
|---|---|
| Prospective students / parents | Correct, instant answers in their own language (e.g. English, Hindi, Telugu) |
| Admission department staff | Fewer repetitive tickets; escalation path for rare/ambiguous queries |
| Institute administration | Trustworthy, auditable responses; low operational cost |
| Regulator (Dept. of Technical Education) | Consistency with published policies; no hallucinated commitments |

## 3. High-level requirements

- **Multilingual** input/output (start: English, Hindi, Telugu; extensible).
- **Grounded answers** with citations to source documents (RAG).
- **Conversational** follow-ups (agentic: clarify → retrieve → answer → escalate).
- **Auditable** logs: query, retrieved sources, generated answer, confidence.
- **Fallbacks:** when a query cannot be grounded, politely redirect / escalate instead of guessing.

## 4. Architecture (target)

```
User → Frontend Chat UI (HTML/JS)
         ↓ POST /api/chat
   Backend Service (Python, FastAPI)
         ↓
   Agent layer (language detect / history / grounding)
         ↓
   RAG: retrieve from official admission documents
         ↓
   Generation: Inception Labs Mercury LLM (`POST /v1/chat/completions`) OR Local Ollama (`ollama` Python SDK)
         ↓
   Grounded answer + citations → UI
```

### Pipeline modules

- `src/backend/rag.py` — `detect_language()`, `tokenize()`, `retrieve(query, faq)`
- `src/backend/inception.py` — `generate_completion(messages, language, model)` (Inception Labs OpenAI-compatible API + offline fallback)
- `src/backend/ollama_client.py` — `list_ollama_models()`, `generate_ollama_completion(messages, model, language)` via official `ollama` Python SDK
- `src/backend/chat_service.py` — `handle_chat(message, history, provider, model)` orchestrating retrieval, grounding prompt, and provider routing
- `src/backend/sessions.py` — SQLite session & message persistence (`chats.db`)

## 5. Acceptance criteria (measurable)

1. ≥ 90% of queries in the pilot FAQ set are answered with a **valid, cited** source.
2. Multilingual responses for **English, Hindi, Telugu** are produced (stub → real models later).
3. Answers never fabricate admission policy facts (hallucination guard via grounding).
4. P95 response time < 2.5s per query on the pilot workload.
5. Escalation path exists for out-of-scope / ambiguous queries.
6. Interaction logs are auditable and exportable.

## 6. Milestones mapped to KLEF CP1/CP2

| Phase | Deliverable | Status |
|---|---|---|
| CP1 · Discovery | Problem framing, stakeholder needs, acceptance criteria (this doc) | ✅ |
| CP1 · Design | Architecture, RAG design, multilingual strategy, data plan | ✅ (draft) |
| CP2 · Build | Frontend + backend + RAG pipeline + AI client wired end-to-end | 🔨 scaffolded |
| CP2 · Validate | Acceptance tests, hallucination checks, UX evaluation | ⏳ |
| Final · Deploy | Demo deploy, docs, presentation, rubric mapping | ⏳ |

## 7. Data plan

- Seed: `src/data/faq-sample.json` (small curated set, English + Hindi + Telugu samples).
- Future: collect official admission notices, brochures, policy PDFs → chunk → embed → index.
- Sources must be versioned and dated; answers must cite the exact source chunk.

## 8. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Hallucinated policy facts | RAG grounding + only-answer-when-retrieved rule |
| Language coverage gaps | Tokenizer/language detector; graceful fallback to English |
| Sensitive/out-of-scope queries | Escalation + content guardrails |
| Latency of diffusion LLM | Caching, retrieval-first, streaming UI |

## 9. Traceability

This document is the single source of truth for the capstone. Each CP1/CP2 objective in
the portal rubric maps to a numbered section above; we will annotate the final report with
the same section numbers to demonstrate coverage.

---

*Generated as part of the EduBot project scaffold — KL University Capstone, AY 2026–27.*
