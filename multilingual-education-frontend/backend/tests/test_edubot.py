# EduBot — Automated Backend Verification Suite (Python stdlib)

import io
import json
import os
import sys
import tempfile
import urllib.error
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from fastapi import HTTPException
from fastapi.testclient import TestClient
from ollama import ResponseError

from src.backend import chat_service, inception, main, ollama_client, rag, sessions


# ==========================================
# TEST HELPERS
# ==========================================

def _sample_faq() -> list[dict]:
    return chat_service.load_faq()


# ==========================================
# RAG TESTS
# ==========================================

def test_rag_btech_abbreviation_and_dot_match() -> None:
    faq = _sample_faq()
    res_dotted = rag.retrieve("What is the eligibility for B.Tech?", faq)
    res_plain = rag.retrieve("btech eligibility", faq)
    assert res_dotted and res_dotted[0]["id"] == "faq-001", res_dotted
    assert res_plain and res_plain[0]["id"] == "faq-001", res_plain


def test_rag_multilingual_hindi_and_telugu() -> None:
    faq = _sample_faq()
    assert rag.detect_language("बी.टेक में प्रवेश के लिए पात्रता क्या है?") == "hi"
    assert rag.detect_language("బి.టెక్ ప్రవేశానికి అర్హతలు ఏమిటి?") == "te"
    assert rag.detect_language("What are the fees?") == "en"

    hi_res = rag.retrieve("बीटेक प्रवेश पात्रता", faq)
    te_res = rag.retrieve("బిటెక్ ప్రవేశం అర్హతలు", faq)
    assert hi_res and hi_res[0]["id"] == "faq-005", hi_res
    assert te_res and te_res[0]["id"] == "faq-006", te_res


def test_rag_stopwords_do_not_false_match_out_of_scope() -> None:
    faq = _sample_faq()
    res = rag.retrieve("What is the hostel WiFi password?", faq)
    assert res == [], f"Expected no match for out-of-scope query, got: {res}"


# ==========================================
# INCEPTION / OPENAI-COMPATIBLE CLIENT TESTS
# ==========================================

def test_inception_offline_mode_without_key() -> None:
    with mock.patch.dict(os.environ, {"INCEPTION_API_KEY": "", "INCEPTION_ENDPOINT": ""}, clear=False):
        assert inception.is_inception_configured() is False
        listed = inception.list_inception_models()
        assert listed["configured"] is False
        assert listed["models"] == []

        out = inception.generate_completion([{"role": "user", "content": "Hello"}], language="en")
        assert out["mode"] == "offline"
        assert "offline mode" in out["text"]


def test_inception_dynamic_models_endpoint_and_auto_select() -> None:
    calls = []

    def fake_urlopen(req, timeout=30.0):
        calls.append({"url": req.full_url, "method": req.get_method(), "auth": req.get_header("Authorization")})
        if req.full_url.endswith("/models"):
            body = json.dumps(
                {
                    "object": "list",
                    "data": [
                        {"id": "dynamic-model-1", "object": "model"},
                        {"id": "dynamic-model-2", "object": "model"},
                    ],
                }
            ).encode("utf-8")
        else:
            sent = json.loads(req.data.decode("utf-8"))
            assert sent["model"] == "dynamic-model-1"
            body = json.dumps(
                {
                    "model": "dynamic-model-1",
                    "choices": [{"message": {"role": "assistant", "content": "Dynamic reply [faq-001]."}}],
                }
            ).encode("utf-8")

        stream = io.BytesIO(body)
        return mock.MagicMock(
            __enter__=lambda self: stream,
            __exit__=lambda self, *args: False,
        )

    env = {
        "INCEPTION_API_KEY": "test-secret-key",
        "INCEPTION_ENDPOINT": "https://api.inceptionlabs.ai/v1/",
        "INCEPTION_MODEL": "",
        "INCEPTION_REASONING_EFFORT": "",
    }
    with mock.patch.dict(os.environ, env, clear=False):
        with mock.patch("urllib.request.urlopen", side_effect=fake_urlopen):
            listed = inception.list_inception_models()
            assert listed["available"] is True
            assert listed["models"] == ["dynamic-model-1", "dynamic-model-2"]
            assert listed["default_model"] == "dynamic-model-1"

            out = inception.generate_completion(
                [{"role": "user", "content": "What is B.Tech eligibility?"}],
                language="en",
            )

    assert calls[0]["url"] == "https://api.inceptionlabs.ai/v1/models"
    assert calls[0]["method"] == "GET"
    assert calls[0]["auth"] == "Bearer test-secret-key"
    assert calls[2]["url"] == "https://api.inceptionlabs.ai/v1/chat/completions"
    assert out["mode"] == "live"
    assert out["model"] == "dynamic-model-1"
    assert out["text"] == "Dynamic reply [faq-001]."


def test_inception_sse_streaming() -> None:
    sse_payload = (
        'data: {"model":"mercury-3","choices":[{"delta":{"content":"Hello "}}]}\n\n'
        'data: {"model":"mercury-3","choices":[{"delta":{"content":"world!"}}]}\n\n'
        'data: [DONE]\n'
    ).encode("utf-8")
    stream = io.BytesIO(sse_payload)

    def fake_urlopen(req, timeout=30.0):
        return mock.MagicMock(
            __enter__=lambda self: stream,
            __exit__=lambda self, *args: False,
        )

    env = {"INCEPTION_API_KEY": "test-secret-key", "INCEPTION_MODEL": "mercury-3"}
    with mock.patch.dict(os.environ, env, clear=False):
        with mock.patch("urllib.request.urlopen", side_effect=fake_urlopen):
            events = list(inception.stream_completion([{"role": "user", "content": "Hi"}]))

    deltas = [e["delta"] for e in events if e["type"] == "delta"]
    assert "".join(deltas) == "Hello world!"
    assert events[-1]["type"] == "done"
    assert events[-1]["model"] == "mercury-3"


def test_inception_http_error_handled_gracefully() -> None:
    err = urllib.error.HTTPError(
        url="https://api.inceptionlabs.ai/v1/chat/completions",
        code=401,
        msg="Unauthorized",
        hdrs=None,
        fp=io.BytesIO(b'{"error":"invalid key"}'),
    )
    with mock.patch.dict(os.environ, {"INCEPTION_API_KEY": "bad-key", "INCEPTION_MODEL": "some-model"}, clear=False):
        with mock.patch("urllib.request.urlopen", side_effect=err):
            out = inception.generate_completion([{"role": "user", "content": "Hello"}])
    assert out["mode"] == "error"
    assert "401" in out["error"]


# ==========================================
# OLLAMA PYTHON SDK CLIENT TESTS
# ==========================================

def test_ollama_list_models_and_connection_error() -> None:
    fake_client = mock.MagicMock()
    fake_client.list.return_value = SimpleNamespace(
        models=[
            SimpleNamespace(model="qwen2.5:7b"),
            SimpleNamespace(model="llama3.2:latest"),
        ]
    )
    with mock.patch("src.backend.ollama_client.Client", return_value=fake_client):
        info = ollama_client.list_ollama_models()
    assert info["available"] is True
    assert info["models"] == ["qwen2.5:7b", "llama3.2:latest"]

    fake_client.list.side_effect = ConnectionError("connection refused")
    with mock.patch("src.backend.ollama_client.Client", return_value=fake_client):
        offline_info = ollama_client.list_ollama_models()
    assert offline_info["available"] is False
    assert offline_info["models"] == []
    assert "Could not reach Ollama" in offline_info["error"]


def test_ollama_chat_completion_streaming_and_response_error() -> None:
    fake_client = mock.MagicMock()
    fake_client.chat.return_value = SimpleNamespace(
        message=SimpleNamespace(content="Eligibility requires Class XII PCM [faq-001].")
    )
    with mock.patch("src.backend.ollama_client.Client", return_value=fake_client):
        out = ollama_client.generate_ollama_completion(
            [{"role": "user", "content": "Eligibility?"}],
            model="qwen2.5:7b",
            language="en",
        )
    assert out["mode"] == "live"
    assert out["model"] == "qwen2.5:7b"
    assert "faq-001" in out["text"]

    fake_client.chat.return_value = iter([
        SimpleNamespace(message=SimpleNamespace(content="Part 1 ")),
        SimpleNamespace(message=SimpleNamespace(content="Part 2")),
    ])
    with mock.patch("src.backend.ollama_client.Client", return_value=fake_client):
        stream_events = list(
            ollama_client.stream_ollama_completion(
                [{"role": "user", "content": "Eligibility?"}],
                model="qwen2.5:7b",
            )
        )
    assert "".join(e["delta"] for e in stream_events if e["type"] == "delta") == "Part 1 Part 2"
    assert stream_events[-1]["type"] == "done"

    fake_client.chat.side_effect = ResponseError("model 'missing' not found", status_code=404)
    with mock.patch("src.backend.ollama_client.Client", return_value=fake_client):
        err_out = ollama_client.generate_ollama_completion(
            [{"role": "user", "content": "Eligibility?"}],
            model="missing",
            language="en",
        )
    assert err_out["mode"] == "error"
    assert "404" in err_out["error"]


# ==========================================
# CHAT SERVICE & ENDPOINT TESTS
# ==========================================

def test_chat_service_provider_routing_and_auto_fallback() -> None:
    def fake_ollama(messages, model=None, language="en"):
        return {
            "text": "Local Ollama grounded reply [faq-001].",
            "model": model or "qwen2.5:7b",
            "language": language,
            "mode": "live",
            "error": None,
        }

    def fake_inception(messages, language="en", model=None):
        return {
            "text": "Inception grounded reply [faq-001].",
            "model": model or "dynamic-model-1",
            "language": language,
            "mode": "live",
            "error": None,
        }

    with mock.patch("src.backend.chat_service.generate_ollama_completion", side_effect=fake_ollama):
        res_ollama = chat_service.handle_chat(
            "What is B.Tech eligibility?",
            provider="ollama",
            model="qwen2.5:7b",
        )
    assert res_ollama["provider"] == "ollama"
    assert res_ollama["model"] == "qwen2.5:7b"
    assert res_ollama["mode"] == "live"

    with mock.patch("src.backend.chat_service.generate_completion", side_effect=fake_inception):
        res_inc = chat_service.handle_chat(
            "What is B.Tech eligibility?",
            provider="inception",
            model="dynamic-model-2",
        )
    assert res_inc["provider"] == "inception"
    assert res_inc["model"] == "dynamic-model-2"
    assert res_inc["mode"] == "live"


def test_chat_service_offline_rag_fallback() -> None:
    with mock.patch.dict(os.environ, {"INCEPTION_API_KEY": "", "INCEPTION_ENDPOINT": ""}, clear=False):
        with mock.patch(
            "src.backend.chat_service.list_ollama_models",
            return_value={"available": False, "models": [], "error": "offline"},
        ):
            res = chat_service.handle_chat("What documents are required?")
    assert res["grounded"] is True
    assert res["mode"] == "rag-fallback"
    assert "faq-003" in res["sources"]
    assert "Class X and XII" in res["reply"]


def test_sessions_and_fastapi_endpoints_including_streaming() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / "test_chats.db"
        sessions.init_db(db_path)

        sid = sessions.ensure_session("non-existent-id", db_path=db_path)
        assert sessions.session_exists(sid, db_path=db_path)
        sessions.add_message(sid, "user", "Hello", db_path=db_path)
        sessions.add_message(sid, "assistant", "Hi there", db_path=db_path)
        msgs = sessions.list_messages(sid, db_path=db_path)
        assert len(msgs) == 2

        with mock.patch.object(sessions, "DB_PATH", db_path):
            client = TestClient(main.app)

            with mock.patch(
                "src.backend.main.list_ollama_models",
                return_value={
                    "available": True,
                    "host": "http://127.0.0.1:11434",
                    "models": ["qwen2.5:7b"],
                    "default_model": "qwen2.5:7b",
                    "error": None,
                },
            ), mock.patch(
                "src.backend.main.list_inception_models",
                return_value={
                    "configured": True,
                    "available": True,
                    "endpoint": "https://api.inceptionlabs.ai/v1",
                    "default_model": "dynamic-model-1",
                    "models": ["dynamic-model-1", "dynamic-model-2"],
                    "error": None,
                },
            ):
                health = client.get("/api/health").json()
                assert health["status"] == "ok"
                assert health["ollama_available"] is True

                catalog = client.get("/api/models").json()
                assert catalog["providers"]["ollama"]["models"] == ["qwen2.5:7b"]
                assert catalog["providers"]["inception"]["models"] == ["dynamic-model-1", "dynamic-model-2"]

            with mock.patch(
                "src.backend.chat_service.stream_ollama_completion",
                return_value=iter([
                    {"type": "delta", "delta": "Tuition ", "model": "qwen2.5:7b"},
                    {"type": "delta", "delta": "info [faq-002].", "model": "qwen2.5:7b"},
                    {"type": "done", "model": "qwen2.5:7b"},
                ]),
            ):
                stream_res = client.post(
                    "/api/chat/stream",
                    json={
                        "message": "What is the fee structure?",
                        "provider": "ollama",
                        "model": "qwen2.5:7b",
                    },
                )
            assert stream_res.status_code == 200
            lines = [json.loads(line) for line in stream_res.text.strip().splitlines() if line.strip()]
            assert lines[0]["type"] == "meta"
            assert lines[-1]["type"] == "done"
            assert lines[-1]["reply"] == "Tuition info [faq-002]."
            stream_sid = lines[-1]["session_id"]

            history_res = main.get_messages(stream_sid)
            assert len(history_res["messages"]) == 2
            assert history_res["messages"][1]["content"] == "Tuition info [faq-002]."

            raised = False
            try:
                main.get_messages("missing-session")
            except HTTPException as exc:
                raised = exc.status_code == 404
            assert raised

            sessions_listing = main.get_sessions()
            assert any(s["id"] == stream_sid for s in sessions_listing["sessions"])
            deleted = main.remove_session(stream_sid)
            assert deleted["deleted"] is True


def test_course_and_website_context_in_prompt_and_history() -> None:
    captured_messages = []

    def fake_ollama(messages, model=None, language="en"):
        captured_messages.append(messages)
        return {
            "text": "Register via Courses -> View Concepts & Register.",
            "model": model or "qwen2.5:7b",
            "language": language,
            "mode": "live",
            "error": None,
        }

    course_ctx = {
        "activeCourse": {
            "id": 1,
            "code": "CS-DP-201",
            "title": "Dynamic Programming in Telugu & English",
            "category": "Algorithms & Data Structures",
            "difficulty": "Intermediate",
            "duration": "45 mins",
            "isEnrolled": True,
            "progress": 50,
            "languages": ["Telugu", "English"],
            "description": "Master memoization and tabulation.",
            "concepts": [{"id": "dp-1", "title": "Memoization", "duration": "12 mins", "summary": "Top-down caching", "completed": True}],
        },
        "enrolledCourses": [{"id": 1, "title": "Dynamic Programming in Telugu & English", "progress": 50}],
        "availableCourses": [{"id": 1, "code": "CS-DP-201", "title": "Dynamic Programming in Telugu & English", "category": "Algorithms", "difficulty": "Intermediate", "duration": "45 mins", "languages": ["Telugu"], "isEnrolled": True}],
    }
    website_ctx = {
        "name": "Uplift — Multilingual Technical Education Platform",
        "registrationGuide": ["Open Courses", "Click View Concepts & Register", "Confirm Course Registration"],
    }

    with mock.patch("src.backend.chat_service.generate_ollama_completion", side_effect=fake_ollama):
        res = chat_service.handle_chat(
            "How do I register for a course?",
            history=[
                {"role": "user", "content": "Hi"},
                {"role": "assistant", "content": "Hello!"},
            ],
            provider="ollama",
            model="qwen2.5:7b",
            language="te",
            course_context=course_ctx,
            website_context=website_ctx,
        )

    assert res["language"] == "te"
    assert res["grounded"] is True
    sent = captured_messages[0]
    assert sent[0]["role"] == "system"
    assert "Dynamic Programming in Telugu & English" in sent[0]["content"]
    assert "How to Register for Courses on the Website" in sent[0]["content"]
    assert "Telugu" in sent[0]["content"]
    assert sent[1]["content"] == "Hi"
    assert sent[2]["content"] == "Hello!"
    assert sent[3]["content"] == "How do I register for a course?"


def test_20_courses_kb_and_multilingual_detection() -> None:
    kb = chat_service.load_courses_kb()
    assert len(kb) == 20
    assert rag.detect_language("தமிழில் விளக்கவும்") == "ta"
    assert rag.detect_language("ಕನ್ನಡದಲ್ಲಿ ವಿವರಿಸಿ") == "kn"
    hits = rag.retrieve("Explain Deadlocks and Coffman conditions in Operating Systems", kb)
    assert hits and hits[0]["id"] == "course-sys-os", hits


# ==========================================
# TEST RUNNER
# ==========================================

def run_all_tests() -> None:
    tests = [
        test_rag_btech_abbreviation_and_dot_match,
        test_rag_multilingual_hindi_and_telugu,
        test_rag_stopwords_do_not_false_match_out_of_scope,
        test_inception_offline_mode_without_key,
        test_inception_dynamic_models_endpoint_and_auto_select,
        test_inception_sse_streaming,
        test_inception_http_error_handled_gracefully,
        test_ollama_list_models_and_connection_error,
        test_ollama_chat_completion_streaming_and_response_error,
        test_chat_service_provider_routing_and_auto_fallback,
        test_chat_service_offline_rag_fallback,
        test_sessions_and_fastapi_endpoints_including_streaming,
        test_course_and_website_context_in_prompt_and_history,
        test_20_courses_kb_and_multilingual_detection,
    ]
    for fn in tests:
        fn()
        print(f"PASS: {fn.__name__}")
    print(f"\nAll {len(tests)} tests passed.")


if __name__ == "__main__":
    run_all_tests()
