# EduBot — Inception Labs AI client (Python)
#
# Uses the OpenAI-compatible API:
#   - GET  {INCEPTION_ENDPOINT}/models            (dynamic model discovery)
#   - POST {INCEPTION_ENDPOINT}/chat/completions  (chat generation & SSE streaming)
#
# Configuration (environment variables or .env):
#   INCEPTION_API_KEY           — API key for Bearer authentication
#   INCEPTION_ENDPOINT          — Base URL (default: https://api.inceptionlabs.ai/v1)
#   INCEPTION_MODEL             — Optional default model ID (otherwise discovered via /models)
#   INCEPTION_REASONING_EFFORT  — Optional reasoning effort (only sent if set)
#   INCEPTION_TIMEOUT           — Request timeout in seconds (default: 30)

import hashlib
import json
import os
import urllib.error
import urllib.request
from pathlib import Path

try:
    from dotenv import load_dotenv
except ImportError:
    load_dotenv = None

ENV_PATH = Path(__file__).resolve().parent.parent.parent / ".env"
DEFAULT_ENDPOINT = "https://api.inceptionlabs.ai/v1"
DEFAULT_TIMEOUT = 30.0

_last_env_mtime: float | None = None


# ==========================================
# CONFIGURATION HELPERS
# ==========================================

def _sync_dotenv() -> None:
    global _last_env_mtime
    if load_dotenv is None or not ENV_PATH.is_file():
        return
    try:
        mtime = ENV_PATH.stat().st_mtime
    except OSError:
        return
    # Reload .env only when its modification time changes so test env patches stay intact.
    if _last_env_mtime != mtime:
        load_dotenv(dotenv_path=ENV_PATH, override=True)
        _last_env_mtime = mtime


def get_inception_config() -> dict:
    _sync_dotenv()

    endpoint = os.environ.get("INCEPTION_ENDPOINT", DEFAULT_ENDPOINT).strip().rstrip("/")
    if not endpoint:
        endpoint = DEFAULT_ENDPOINT

    model = os.environ.get("INCEPTION_MODEL", "").strip()
    api_key = os.environ.get("INCEPTION_API_KEY", "").strip()
    reasoning_effort = os.environ.get("INCEPTION_REASONING_EFFORT", "").strip()

    raw_timeout = os.environ.get("INCEPTION_TIMEOUT", str(DEFAULT_TIMEOUT)).strip()
    try:
        timeout = float(raw_timeout)
    except ValueError:
        timeout = DEFAULT_TIMEOUT

    return {
        "endpoint": endpoint,
        "model": model,
        "api_key": api_key,
        "reasoning_effort": reasoning_effort,
        "timeout": timeout,
    }


def is_inception_configured() -> bool:
    cfg = get_inception_config()
    if cfg["api_key"]:
        return True
    # Allow local OpenAI-compatible endpoints without an API key.
    return cfg["endpoint"].startswith("http://127.0.0.1") or cfg["endpoint"].startswith("http://localhost")


def _build_headers(api_key: str) -> dict:
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": "edubot/0.5",
    }
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"
    return headers


# ==========================================
# DYNAMIC MODEL DISCOVERY (/models)
# ==========================================

def list_inception_models() -> dict:
    cfg = get_inception_config()
    if not is_inception_configured():
        return {
            "configured": False,
            "available": False,
            "endpoint": cfg["endpoint"],
            "default_model": cfg["model"],
            "models": [],
            "error": "INCEPTION_API_KEY is not set.",
        }

    url = f"{cfg['endpoint']}/models"
    req = urllib.request.Request(
        url=url,
        headers=_build_headers(cfg["api_key"]),
        method="GET",
    )

    try:
        with urllib.request.urlopen(req, timeout=cfg["timeout"]) as resp:
            raw_body = resp.read().decode("utf-8")
        data = json.loads(raw_body)
        entries = data.get("data") or []
        models = []
        for item in entries:
            if isinstance(item, dict) and item.get("id"):
                model_id = str(item["id"]).strip()
                if model_id and model_id not in models:
                    models.append(model_id)

        default_model = cfg["model"] if cfg["model"] else (models[0] if models else "")
        return {
            "configured": True,
            "available": True,
            "endpoint": cfg["endpoint"],
            "default_model": default_model,
            "models": models,
            "error": None,
        }
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:300]
        return {
            "configured": True,
            "available": False,
            "endpoint": cfg["endpoint"],
            "default_model": cfg["model"],
            "models": [],
            "error": f"HTTP {exc.code}: {detail}",
        }
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
        return {
            "configured": True,
            "available": False,
            "endpoint": cfg["endpoint"],
            "default_model": cfg["model"],
            "models": [],
            "error": str(exc),
        }


# ==========================================
# COMPLETION GENERATION (/chat/completions)
# ==========================================

def _extract_reply_text(data: dict) -> str:
    choices = data.get("choices") or []
    if not choices:
        return ""
    message = choices[0].get("message") or {}
    content = message.get("content")
    if isinstance(content, str):
        return content.strip()
    return ""


def _extract_stream_delta(data: dict) -> str:
    choices = data.get("choices") or []
    if not choices:
        return ""
    delta = choices[0].get("delta") or {}
    content = delta.get("content")
    if isinstance(content, str):
        return content
    return ""


def _last_user_prompt(messages: list[dict]) -> str:
    for msg in reversed(messages):
        if msg.get("role") == "user":
            return str(msg.get("content", ""))
    return ""


def _offline_response(prompt_preview: str, model: str, language: str) -> dict:
    tag = hashlib.sha1(prompt_preview.encode("utf-8")).hexdigest()[:8]
    model_label = model or "unselected"
    text = (
        f"[offline mode] received: “{prompt_preview[:120]}” "
        f"(lang={language}, model={model_label}, tag={tag}). "
        "Set INCEPTION_API_KEY in .env to enable live generation."
    )
    return {
        "text": text,
        "model": model,
        "language": language,
        "mode": "offline",
        "error": None,
    }


def _resolve_selected_model(cfg: dict, model: str | None) -> tuple[str, str | None]:
    selected_model = (model or "").strip() or cfg["model"]
    if selected_model:
        return selected_model, None

    inventory = list_inception_models()
    if not inventory["available"]:
        return "", inventory["error"] or "Failed to query /models endpoint."
    if not inventory["models"]:
        return "", "No models returned by /models endpoint."
    return inventory["models"][0], None


def generate_completion(
    messages: list[dict],
    language: str = "en",
    model: str | None = None,
    temperature: float = 0.5,
    max_completion_tokens: int = 1024,
) -> dict:
    cfg = get_inception_config()
    selected_model = (model or "").strip() or cfg["model"]

    if not is_inception_configured():
        return _offline_response(_last_user_prompt(messages), selected_model, language)

    selected_model, resolve_error = _resolve_selected_model(cfg, model)
    if resolve_error:
        return {
            "text": "",
            "model": "",
            "language": language,
            "mode": "error",
            "error": resolve_error,
        }

    url = f"{cfg['endpoint']}/chat/completions"
    payload: dict = {
        "model": selected_model,
        "messages": messages,
        "temperature": temperature,
        "max_completion_tokens": max_completion_tokens,
    }

    if cfg["reasoning_effort"]:
        payload["reasoning_effort"] = cfg["reasoning_effort"]

    req = urllib.request.Request(
        url=url,
        data=json.dumps(payload).encode("utf-8"),
        headers=_build_headers(cfg["api_key"]),
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=cfg["timeout"]) as resp:
            raw_body = resp.read().decode("utf-8")
        data = json.loads(raw_body)
        reply_text = _extract_reply_text(data)
        if not reply_text:
            return {
                "text": "",
                "model": data.get("model", selected_model),
                "language": language,
                "mode": "error",
                "error": "Empty completion content from /chat/completions.",
            }
        return {
            "text": reply_text,
            "model": data.get("model", selected_model),
            "language": language,
            "mode": "live",
            "error": None,
            "usage": data.get("usage"),
        }
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:300]
        return {
            "text": "",
            "model": selected_model,
            "language": language,
            "mode": "error",
            "error": f"HTTP {exc.code}: {detail}",
        }
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
        return {
            "text": "",
            "model": selected_model,
            "language": language,
            "mode": "error",
            "error": str(exc),
        }


def stream_completion(
    messages: list[dict],
    language: str = "en",
    model: str | None = None,
    temperature: float = 0.5,
    max_completion_tokens: int = 1024,
):
    cfg = get_inception_config()
    selected_model = (model or "").strip() or cfg["model"]

    if not is_inception_configured():
        offline = _offline_response(_last_user_prompt(messages), selected_model, language)
        yield {"type": "offline", "text": offline["text"], "model": selected_model}
        return

    selected_model, resolve_error = _resolve_selected_model(cfg, model)
    if resolve_error:
        yield {"type": "error", "model": "", "error": resolve_error}
        return

    url = f"{cfg['endpoint']}/chat/completions"
    payload: dict = {
        "model": selected_model,
        "messages": messages,
        "temperature": temperature,
        "max_completion_tokens": max_completion_tokens,
        "stream": True,
    }
    if cfg["reasoning_effort"]:
        payload["reasoning_effort"] = cfg["reasoning_effort"]

    headers = _build_headers(cfg["api_key"])
    headers["Accept"] = "text/event-stream"

    req = urllib.request.Request(
        url=url,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )

    try:
        actual_model = selected_model
        emitted = False
        with urllib.request.urlopen(req, timeout=cfg["timeout"]) as resp:
            for raw_line in resp:
                line = raw_line.decode("utf-8", errors="replace").strip()
                if not line or not line.startswith("data:"):
                    continue
                data_str = line[5:].strip()
                if data_str == "[DONE]":
                    break
                try:
                    chunk = json.loads(data_str)
                except json.JSONDecodeError:
                    continue
                if chunk.get("model"):
                    actual_model = str(chunk["model"])
                delta = _extract_stream_delta(chunk)
                if delta:
                    emitted = True
                    yield {"type": "delta", "delta": delta, "model": actual_model}
        if not emitted:
            yield {
                "type": "error",
                "model": actual_model,
                "error": "Empty stream response from /chat/completions.",
            }
            return
        yield {"type": "done", "model": actual_model}
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:300]
        yield {"type": "error", "model": selected_model, "error": f"HTTP {exc.code}: {detail}"}
    except (urllib.error.URLError, TimeoutError) as exc:
        yield {"type": "error", "model": selected_model, "error": str(exc)}


_sync_dotenv()
