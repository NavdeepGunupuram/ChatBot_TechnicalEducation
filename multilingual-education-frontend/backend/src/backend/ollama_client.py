# EduBot — Ollama Python SDK client
#
# Uses the official `ollama` Python SDK (Client.list / Client.chat) to talk to a
# local or remote Ollama daemon (default: http://127.0.0.1:11434).
#
# Configuration (environment variables or .env):
#   OLLAMA_HOST     — Ollama server URL (default: http://127.0.0.1:11434)
#   OLLAMA_MODEL    — Default Ollama model name (optional, e.g. qwen2.5:7b)
#   OLLAMA_TIMEOUT  — Request timeout in seconds (default: 60)

import os
from pathlib import Path

import httpx
from ollama import Client, ResponseError

try:
    from dotenv import load_dotenv
except ImportError:
    load_dotenv = None

ENV_PATH = Path(__file__).resolve().parent.parent.parent / ".env"
DEFAULT_OLLAMA_HOST = "http://127.0.0.1:11434"
DEFAULT_OLLAMA_TIMEOUT = 60.0

_last_env_mtime: float | None = None


# ==========================================
# CONFIGURATION & CLIENT HELPERS
# ==========================================

def _sync_dotenv() -> None:
    global _last_env_mtime
    if load_dotenv is None or not ENV_PATH.is_file():
        return
    try:
        mtime = ENV_PATH.stat().st_mtime
    except OSError:
        return
    if _last_env_mtime != mtime:
        load_dotenv(dotenv_path=ENV_PATH, override=True)
        _last_env_mtime = mtime


def get_ollama_config() -> dict:
    _sync_dotenv()
    host = os.environ.get("OLLAMA_HOST", DEFAULT_OLLAMA_HOST).strip().rstrip("/")
    if not host:
        host = DEFAULT_OLLAMA_HOST

    default_model = os.environ.get("OLLAMA_MODEL", "").strip()

    raw_timeout = os.environ.get("OLLAMA_TIMEOUT", str(DEFAULT_OLLAMA_TIMEOUT)).strip()
    try:
        timeout = float(raw_timeout)
    except ValueError:
        timeout = DEFAULT_OLLAMA_TIMEOUT

    return {
        "host": host,
        "model": default_model,
        "timeout": timeout,
    }


def _build_client(cfg: dict, timeout_override: float | None = None) -> Client:
    timeout = timeout_override if timeout_override is not None else cfg["timeout"]
    return Client(host=cfg["host"], timeout=timeout)


def _extract_model_name(entry) -> str:
    if isinstance(entry, dict):
        return str(entry.get("model") or entry.get("name") or "").strip()
    model_attr = getattr(entry, "model", None)
    if model_attr:
        return str(model_attr).strip()
    name_attr = getattr(entry, "name", None)
    if name_attr:
        return str(name_attr).strip()
    return ""


def _extract_chat_content(response, strip_text: bool = True) -> str:
    if isinstance(response, dict):
        msg = response.get("message") or {}
        raw = str(msg.get("content", ""))
        return raw.strip() if strip_text else raw
    msg = getattr(response, "message", None)
    if msg is not None:
        content = getattr(msg, "content", None)
        if isinstance(content, str):
            return content.strip() if strip_text else content
    return ""


def _resolve_ollama_model(cfg: dict, model: str | None) -> tuple[str, str | None]:
    selected_model = (model or "").strip() or cfg["model"]
    if selected_model:
        return selected_model, None

    inventory = list_ollama_models()
    if not inventory["available"]:
        return "", inventory["error"]
    if not inventory["models"]:
        return "", "No Ollama models installed. Run 'ollama pull <model>' first."
    return inventory["models"][0], None


# ==========================================
# MODEL DISCOVERY & CHAT COMPLETION
# ==========================================

def list_ollama_models(timeout_override: float | None = None) -> dict:
    cfg = get_ollama_config()
    try:
        client = _build_client(cfg, timeout_override=timeout_override)
        response = client.list()
        raw_models = getattr(response, "models", None)
        if raw_models is None and isinstance(response, dict):
            raw_models = response.get("models", [])
        raw_models = raw_models or []

        models = []
        for entry in raw_models:
            name = _extract_model_name(entry)
            if name:
                models.append(name)

        default_model = cfg["model"] if cfg["model"] else (models[0] if models else "")
        return {
            "available": True,
            "host": cfg["host"],
            "models": models,
            "default_model": default_model,
            "error": None,
        }
    except ResponseError as exc:
        return {
            "available": False,
            "host": cfg["host"],
            "models": [],
            "default_model": cfg["model"],
            "error": f"Ollama API error ({exc.status_code}): {exc.error}",
        }
    except (OSError, ConnectionError, httpx.HTTPError, ValueError) as exc:
        return {
            "available": False,
            "host": cfg["host"],
            "models": [],
            "default_model": cfg["model"],
            "error": f"Could not reach Ollama at {cfg['host']}: {exc}",
        }


def generate_ollama_completion(
    messages: list[dict],
    model: str | None = None,
    language: str = "en",
    temperature: float = 0.5,
) -> dict:
    cfg = get_ollama_config()
    selected_model, resolve_error = _resolve_ollama_model(cfg, model)
    if resolve_error:
        return {
            "text": "",
            "model": "",
            "language": language,
            "mode": "error",
            "error": resolve_error,
        }

    try:
        client = _build_client(cfg)
        response = client.chat(
            model=selected_model,
            messages=messages,
            options={"temperature": temperature},
            stream=False,
        )
        text = _extract_chat_content(response, strip_text=True)
        if not text:
            return {
                "text": "",
                "model": selected_model,
                "language": language,
                "mode": "error",
                "error": f"Empty response from Ollama model '{selected_model}'.",
            }
        return {
            "text": text,
            "model": selected_model,
            "language": language,
            "mode": "live",
            "error": None,
        }
    except ResponseError as exc:
        return {
            "text": "",
            "model": selected_model,
            "language": language,
            "mode": "error",
            "error": f"Ollama error ({exc.status_code}): {exc.error}",
        }
    except (OSError, ConnectionError, httpx.HTTPError, ValueError) as exc:
        return {
            "text": "",
            "model": selected_model,
            "language": language,
            "mode": "error",
            "error": f"Could not reach Ollama at {cfg['host']}: {exc}",
        }


def stream_ollama_completion(
    messages: list[dict],
    model: str | None = None,
    language: str = "en",
    temperature: float = 0.5,
):
    cfg = get_ollama_config()
    selected_model, resolve_error = _resolve_ollama_model(cfg, model)
    if resolve_error:
        yield {"type": "error", "model": "", "error": resolve_error}
        return

    try:
        client = _build_client(cfg)
        stream = client.chat(
            model=selected_model,
            messages=messages,
            options={"temperature": temperature},
            stream=True,
        )
        emitted = False
        for chunk in stream:
            delta = _extract_chat_content(chunk, strip_text=False)
            if delta:
                emitted = True
                yield {"type": "delta", "delta": delta, "model": selected_model}
        if not emitted:
            yield {
                "type": "error",
                "model": selected_model,
                "error": f"Empty stream response from Ollama model '{selected_model}'.",
            }
            return
        yield {"type": "done", "model": selected_model}
    except ResponseError as exc:
        yield {
            "type": "error",
            "model": selected_model,
            "error": f"Ollama error ({exc.status_code}): {exc.error}",
        }
    except (OSError, ConnectionError, httpx.HTTPError, ValueError) as exc:
        yield {
            "type": "error",
            "model": selected_model,
            "error": f"Could not reach Ollama at {cfg['host']}: {exc}",
        }


_sync_dotenv()
