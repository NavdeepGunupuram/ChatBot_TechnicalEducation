# EduBot — FastAPI backend (Python)
# Serves the frontend and exposes /api/chat, /api/chat/stream, /api/health, /api/models, /api/sessions.

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .chat_service import handle_chat, stream_chat
from .inception import get_inception_config, is_inception_configured, list_inception_models
from .ollama_client import list_ollama_models
from .sessions import (
    add_message,
    delete_session,
    ensure_session,
    list_messages,
    list_sessions,
    session_exists,
    update_session_title_if_default,
)

FRONTEND_DIR = Path(__file__).resolve().parent.parent.parent.parent / "dist"

app = FastAPI(title="EduBot — AIML-10 Admission & Course Assistant", version="0.5.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)
    session_id: str | None = None
    provider: Literal["auto", "inception", "ollama"] = "auto"
    model: str | None = Field(default=None, max_length=120)
    language: str | None = Field(default=None, max_length=16)
    course_context: dict[str, Any] | None = None
    website_context: dict[str, Any] | None = None


# ==========================================
# HEALTH & MODEL DISCOVERY ENDPOINTS
# ==========================================

@app.get("/api/health")
def health() -> dict:
    cfg = get_inception_config()
    ollama_info = list_ollama_models(timeout_override=3.0)
    return {
        "status": "ok",
        "service": "edubot",
        "inception_configured": is_inception_configured(),
        "inception_model": cfg["model"],
        "ollama_available": ollama_info["available"],
        "ollama_models": ollama_info["models"],
        "ts": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/models")
def models() -> dict:
    return {
        "providers": {
            "ollama": list_ollama_models(),
            "inception": list_inception_models(),
        }
    }


# ==========================================
# CHAT & SESSION ENDPOINTS
# ==========================================

@app.post("/api/chat")
def chat(req: ChatRequest) -> dict:
    message = req.message.strip()
    if not message:
        raise HTTPException(status_code=422, detail="Message cannot be blank.")

    session_id = ensure_session(req.session_id, title=message[:60])
    history = list_messages(session_id, limit=16)

    result = handle_chat(
        message,
        history=history,
        provider=req.provider,
        model=req.model,
        language=req.language,
        course_context=req.course_context,
        website_context=req.website_context,
    )
    result["session_id"] = session_id

    add_message(session_id, "user", message)
    add_message(session_id, "assistant", result["reply"])
    update_session_title_if_default(session_id, message[:60])
    return result


@app.post("/api/chat/stream")
def chat_stream(req: ChatRequest) -> StreamingResponse:
    message = req.message.strip()
    if not message:
        raise HTTPException(status_code=422, detail="Message cannot be blank.")

    session_id = ensure_session(req.session_id, title=message[:60])
    history = list_messages(session_id, limit=16)

    def event_generator():
        final_reply = ""
        for event in stream_chat(
            message,
            history=history,
            provider=req.provider,
            model=req.model,
            language=req.language,
            course_context=req.course_context,
            website_context=req.website_context,
        ):
            payload = dict(event)
            if payload.get("type") in ("meta", "done"):
                payload["session_id"] = session_id
            if payload.get("type") == "done":
                final_reply = payload.get("reply", "")
            yield json.dumps(payload, ensure_ascii=False) + "\n"

        if final_reply:
            add_message(session_id, "user", message)
            add_message(session_id, "assistant", final_reply)
            update_session_title_if_default(session_id, message[:60])

    return StreamingResponse(
        event_generator(),
        media_type="application/x-ndjson",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@app.get("/api/sessions")
def get_sessions() -> dict:
    return {"sessions": list_sessions(limit=30)}


@app.get("/api/sessions/{session_id}/messages")
def get_messages(session_id: str) -> dict:
    if not session_exists(session_id):
        raise HTTPException(status_code=404, detail="Session not found.")
    return {"session_id": session_id, "messages": list_messages(session_id)}


@app.delete("/api/sessions/{session_id}")
def remove_session(session_id: str) -> dict:
    if not delete_session(session_id):
        raise HTTPException(status_code=404, detail="Session not found.")
    return {"deleted": True, "session_id": session_id}


# Serve the built React frontend when dist/ exists (API routes above are matched first).
if FRONTEND_DIR.is_dir():
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
