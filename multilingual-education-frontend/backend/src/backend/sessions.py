# EduBot — SQLite chat sessions (Python standard library)

import sqlite3
import uuid
from contextlib import contextmanager
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "data" / "chats.db"


# ==========================================
# DATABASE CONNECTION & SCHEMA
# ==========================================

def _resolve_db_path(db_path: Path | None = None) -> Path:
    return db_path if db_path is not None else DB_PATH


@contextmanager
def _session_conn(db_path: Path | None = None):
    target = _resolve_db_path(db_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(target, timeout=10.0)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("PRAGMA foreign_keys = ON")
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db(db_path: Path | None = None) -> None:
    with _session_conn(db_path) as conn:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS sessions ("
            "  id TEXT PRIMARY KEY,"
            "  title TEXT NOT NULL DEFAULT 'New conversation',"
            "  created_at TEXT NOT NULL DEFAULT (datetime('now'))"
            ")"
        )
        cols = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(sessions)").fetchall()
        }
        if "title" not in cols:
            conn.execute(
                "ALTER TABLE sessions ADD COLUMN title TEXT NOT NULL DEFAULT 'New conversation'"
            )
        conn.execute(
            "CREATE TABLE IF NOT EXISTS messages ("
            "  id INTEGER PRIMARY KEY AUTOINCREMENT,"
            "  session_id TEXT NOT NULL,"
            "  role TEXT NOT NULL,"
            "  content TEXT NOT NULL,"
            "  created_at TEXT NOT NULL DEFAULT (datetime('now')),"
            "  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE"
            ")"
        )


# ==========================================
# SESSION & MESSAGE OPERATIONS
# ==========================================

def session_exists(session_id: str, db_path: Path | None = None) -> bool:
    with _session_conn(db_path) as conn:
        row = conn.execute(
            "SELECT 1 FROM sessions WHERE id = ?",
            (session_id,),
        ).fetchone()
    return row is not None


def create_session(title: str = "New conversation", db_path: Path | None = None) -> str:
    session_id = str(uuid.uuid4())
    clean_title = (title or "New conversation").strip()[:80] or "New conversation"
    with _session_conn(db_path) as conn:
        conn.execute(
            "INSERT INTO sessions (id, title) VALUES (?, ?)",
            (session_id, clean_title),
        )
    return session_id


def ensure_session(
    session_id: str | None,
    title: str = "New conversation",
    db_path: Path | None = None,
) -> str:
    if session_id and session_exists(session_id, db_path=db_path):
        return session_id
    return create_session(title=title, db_path=db_path)


def update_session_title_if_default(
    session_id: str,
    title: str,
    db_path: Path | None = None,
) -> None:
    clean_title = (title or "").strip()[:60]
    if not clean_title:
        return
    with _session_conn(db_path) as conn:
        conn.execute(
            "UPDATE sessions SET title = ? WHERE id = ? AND (title IS NULL OR title = '' OR title = 'New conversation')",
            (clean_title, session_id),
        )


def list_sessions(limit: int = 30, db_path: Path | None = None) -> list[dict]:
    with _session_conn(db_path) as conn:
        rows = conn.execute(
            "SELECT s.id, "
            "  CASE "
            "    WHEN s.title IS NOT NULL AND s.title != '' AND s.title != 'New conversation' THEN s.title "
            "    ELSE COALESCE("
            "      (SELECT SUBSTR(TRIM(m2.content), 1, 56) FROM messages m2 WHERE m2.session_id = s.id AND m2.role = 'user' ORDER BY m2.id ASC LIMIT 1), "
            "      'Conversation'"
            "    ) "
            "  END AS title, "
            "  s.created_at, "
            "  COUNT(m.id) AS message_count, "
            "  COALESCE(MAX(m.created_at), s.created_at) AS updated_at "
            "FROM sessions s "
            "INNER JOIN messages m ON m.session_id = s.id "
            "GROUP BY s.id "
            "HAVING COUNT(m.id) > 0 "
            "ORDER BY updated_at DESC, s.rowid DESC "
            "LIMIT ?",
            (limit,),
        ).fetchall()
    return [dict(row) for row in rows]


def delete_session(session_id: str, db_path: Path | None = None) -> bool:
    with _session_conn(db_path) as conn:
        cur = conn.execute("DELETE FROM sessions WHERE id = ?", (session_id,))
        return cur.rowcount > 0


def add_message(session_id: str, role: str, content: str, db_path: Path | None = None) -> None:
    if not session_exists(session_id, db_path=db_path):
        raise ValueError(f"Unknown session_id: {session_id}")
    with _session_conn(db_path) as conn:
        conn.execute(
            "INSERT INTO messages (session_id, role, content) VALUES (?, ?, ?)",
            (session_id, role, content),
        )


def list_messages(session_id: str, limit: int | None = None, db_path: Path | None = None) -> list[dict]:
    with _session_conn(db_path) as conn:
        if limit is not None and limit > 0:
            rows = conn.execute(
                "SELECT role, content, created_at FROM ("
                "  SELECT id, role, content, created_at FROM messages "
                "  WHERE session_id = ? ORDER BY id DESC LIMIT ?"
                ") ORDER BY id ASC",
                (session_id, limit),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT role, content, created_at FROM messages "
                "WHERE session_id = ? ORDER BY id ASC",
                (session_id,),
            ).fetchall()
    return [dict(row) for row in rows]


init_db()
