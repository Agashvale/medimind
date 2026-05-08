import sqlite3
import os
from datetime import datetime, date, timedelta
from typing import Optional

DB_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "medimind.db")


def _conn() -> sqlite3.Connection:
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    return sqlite3.connect(DB_PATH)


def init_db():
    with _conn() as con:
        con.execute("""
            CREATE TABLE IF NOT EXISTS mood_history (
                id                INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp         TEXT NOT NULL,
                user_message      TEXT NOT NULL,
                mood_score        REAL,
                safety_level      TEXT NOT NULL,
                keywords_detected TEXT DEFAULT '',
                summary           TEXT
            )
        """)
        # Migration for databases created before keywords_detected column existed
        try:
            con.execute("ALTER TABLE mood_history ADD COLUMN keywords_detected TEXT DEFAULT ''")
        except Exception:
            pass
        con.commit()


def save_mood_entry(
    user_message: str,
    mood_score: float,
    mood_level: str,
    keywords_detected: str = "",
    summary: str = "",
):
    init_db()
    with _conn() as con:
        con.execute(
            "INSERT INTO mood_history "
            "(timestamp, user_message, mood_score, safety_level, keywords_detected, summary) "
            "VALUES (?,?,?,?,?,?)",
            (
                datetime.now().isoformat(),
                user_message,
                mood_score,
                mood_level,
                keywords_detected,
                summary,
            ),
        )
        con.commit()


def get_mood_history(limit: int = 30) -> list[dict]:
    init_db()
    with _conn() as con:
        rows = con.execute(
            "SELECT timestamp, user_message, mood_score, safety_level, keywords_detected, summary "
            "FROM mood_history ORDER BY id DESC LIMIT ?",
            (limit,),
        ).fetchall()
    return [
        {
            "timestamp": r[0],
            "user_message": r[1],
            "mood_score": float(r[2]) if r[2] is not None else 5.0,
            "safety_level": r[3],
            "mood_level": r[3],
            "keywords_detected": r[4] or "",
            "summary": r[5] or "",
        }
        for r in rows
    ]


def get_mood_stats() -> dict:
    """Returns weekly stats and trend for the wellness journal."""
    init_db()
    today = date.today()
    week_start = (today - timedelta(days=today.weekday())).isoformat()

    with _conn() as con:
        week_rows = con.execute(
            "SELECT mood_score FROM mood_history WHERE timestamp >= ?",
            (week_start,),
        ).fetchall()
        recent = con.execute(
            "SELECT mood_score FROM mood_history ORDER BY id DESC LIMIT 10",
        ).fetchall()

    week_count = len(week_rows)
    avg_score = 0.0
    trend = "➡️ Stable"

    if week_rows:
        scores = [r[0] for r in week_rows if r[0] is not None]
        avg_score = round(sum(scores) / len(scores), 1) if scores else 0.0

    if len(recent) >= 4:
        half = len(recent) // 2
        newer = [r[0] for r in recent[:half] if r[0] is not None]
        older = [r[0] for r in recent[half:] if r[0] is not None]
        if newer and older:
            diff = (sum(newer) / len(newer)) - (sum(older) / len(older))
            if diff >= 0.5:
                trend = "📈 Improving"
            elif diff <= -0.5:
                trend = "📉 Declining"

    return {"week_count": week_count, "avg_score": avg_score, "trend": trend}


def get_checkin_streak() -> int:
    """Returns number of consecutive days (ending today or yesterday) with a check-in."""
    init_db()
    with _conn() as con:
        rows = con.execute(
            "SELECT DATE(timestamp) AS d FROM mood_history GROUP BY d ORDER BY d DESC LIMIT 365"
        ).fetchall()

    if not rows:
        return 0

    date_set = {date.fromisoformat(r[0]) for r in rows}
    today = date.today()
    check = today if today in date_set else today - timedelta(days=1)
    streak = 0

    while check in date_set:
        streak += 1
        check -= timedelta(days=1)

    return streak


def get_today_mood() -> Optional[dict]:
    """Returns the most recent mood entry from today, or None."""
    init_db()
    with _conn() as con:
        row = con.execute(
            "SELECT timestamp, mood_score, safety_level, keywords_detected "
            "FROM mood_history WHERE DATE(timestamp) = ? ORDER BY id DESC LIMIT 1",
            (date.today().isoformat(),),
        ).fetchone()
    if not row:
        return None
    return {
        "timestamp": row[0],
        "mood_score": float(row[1]) if row[1] else 5.0,
        "mood_level": row[2],
        "keywords_detected": row[3] or "",
    }


def clear_mood_history():
    init_db()
    with _conn() as con:
        con.execute("DELETE FROM mood_history")
        con.commit()
