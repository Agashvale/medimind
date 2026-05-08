import sqlite3
import os
import json
from datetime import datetime, timedelta

DB_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "medimind.db")


def _conn() -> sqlite3.Connection:
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    c = sqlite3.connect(DB_PATH)
    c.row_factory = sqlite3.Row
    return c


def init_ethics_db():
    with _conn() as c:
        c.executescript("""
            CREATE TABLE IF NOT EXISTS consent (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                recorded_at TEXT NOT NULL,
                version     TEXT NOT NULL DEFAULT '1.0',
                accepted    INTEGER NOT NULL DEFAULT 1
            );
            CREATE TABLE IF NOT EXISTS audit_log (
                id        INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                action    TEXT NOT NULL,
                detail    TEXT DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS drug_checks (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp   TEXT NOT NULL,
                medications TEXT NOT NULL,
                result_json TEXT DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS rate_limits (
                id        INTEGER PRIMARY KEY AUTOINCREMENT,
                endpoint  TEXT NOT NULL,
                timestamp TEXT NOT NULL
            );
        """)


def record_consent(version: str = "1.0"):
    init_ethics_db()
    with _conn() as c:
        c.execute(
            "INSERT INTO consent (recorded_at, version, accepted) VALUES (?, ?, 1)",
            (datetime.utcnow().isoformat(), version),
        )


def get_consent_status() -> dict:
    init_ethics_db()
    with _conn() as c:
        row = c.execute(
            "SELECT recorded_at, version FROM consent ORDER BY id DESC LIMIT 1"
        ).fetchone()
    if row:
        return {"has_consented": True, "recorded_at": row["recorded_at"], "version": row["version"]}
    return {"has_consented": False}


def log_audit(action: str, detail: any = ""):
    init_ethics_db()
    if isinstance(detail, (dict, list)):
        detail = json.dumps(detail)
    with _conn() as c:
        c.execute(
            "INSERT INTO audit_log (timestamp, action, detail) VALUES (?, ?, ?)",
            (datetime.utcnow().isoformat(), action, str(detail)),
        )


def require_rate_limit(endpoint: str, max_calls: int = 100, window_seconds: int = 3600):
    if not check_rate_limit(endpoint, max_calls, window_seconds):
        from fastapi import HTTPException
        raise HTTPException(status_code=429, detail="Rate limit exceeded")


def check_rate_limit(endpoint: str, max_calls: int = 20, window_seconds: int = 3600) -> bool:
    """Returns True if the request is allowed, False if rate-limited."""
    init_ethics_db()
    cutoff = (datetime.utcnow() - timedelta(seconds=window_seconds)).isoformat()
    with _conn() as c:
        count = c.execute(
            "SELECT COUNT(*) FROM rate_limits WHERE endpoint=? AND timestamp>?",
            (endpoint, cutoff),
        ).fetchone()[0]
        if count >= max_calls:
            return False
        c.execute(
            "INSERT INTO rate_limits (endpoint, timestamp) VALUES (?, ?)",
            (endpoint, datetime.utcnow().isoformat()),
        )
        return True


def log_drug_check(medications: list, result: list):
    init_ethics_db()
    with _conn() as c:
        c.execute(
            "INSERT INTO drug_checks (timestamp, medications, result_json) VALUES (?, ?, ?)",
            (datetime.utcnow().isoformat(), ", ".join(medications), json.dumps(result)),
        )


def check_crisis_trend() -> bool:
    """Returns True if the last 3 mood entries are all DISTRESSED or CRISIS."""
    from tools.memory import init_db as _init_mem
    _init_mem()
    with _conn() as c:
        rows = c.execute(
            "SELECT safety_level FROM mood_history ORDER BY id DESC LIMIT 3"
        ).fetchall()
    if len(rows) < 3:
        return False
    return all(r["safety_level"] in ("DISTRESSED", "CRISIS") for r in rows)


def get_all_user_data() -> dict:
    init_ethics_db()
    from tools.memory import init_db as _init_mem
    _init_mem()
    with _conn() as c:
        return {
            "mood_history": [dict(r) for r in c.execute("SELECT * FROM mood_history").fetchall()],
            "consent":      [dict(r) for r in c.execute("SELECT * FROM consent").fetchall()],
            "audit_log":    [dict(r) for r in c.execute("SELECT * FROM audit_log").fetchall()],
            "drug_checks":  [dict(r) for r in c.execute("SELECT * FROM drug_checks").fetchall()],
        }


def delete_all_user_data():
    init_ethics_db()
    with _conn() as c:
        for table in ("consent", "audit_log", "drug_checks", "rate_limits"):
            c.execute(f"DELETE FROM {table}")


def save_mood_session(level: str, score: float, summary: str, flagged_crisis: bool = False):
    from tools.memory import save_mood_entry
    save_mood_entry(
        user_message=summary,
        mood_score=score,
        mood_level=level,
        summary=summary,
        keywords_detected="crisis" if flagged_crisis else ""
    )


def get_mood_history(limit: int = 30):
    from tools.memory import get_mood_history as _get_mh
    return _get_mh(limit)
