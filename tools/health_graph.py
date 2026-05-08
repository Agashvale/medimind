import sqlite3
import json
import os
from datetime import datetime, timedelta

from tools.database import DB_PATH


def _raw_conn() -> sqlite3.Connection:
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def _ensure_health_graph_table():
    conn = _raw_conn()
    try:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS health_graph (
                id         INTEGER PRIMARY KEY AUTOINCREMENT,
                event_type TEXT NOT NULL,
                event_data TEXT NOT NULL,
                timestamp  TEXT DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.commit()
    finally:
        conn.close()


def update_health_graph(event_type: str, data: dict):
    _ensure_health_graph_table()
    conn = _raw_conn()
    try:
        conn.execute(
            "INSERT INTO health_graph (event_type, event_data) VALUES (?, ?)",
            (event_type, json.dumps(data)),
        )
        conn.commit()
    finally:
        conn.close()


def get_health_snapshot() -> dict:
    from tools.memory import init_db as _init_mem
    _init_mem()
    _ensure_health_graph_table()

    cutoff_7d  = (datetime.now() - timedelta(days=7)).isoformat()
    cutoff_30d = (datetime.now() - timedelta(days=30)).isoformat()

    conn = _raw_conn()
    try:
        moods = conn.execute(
            "SELECT mood_score, safety_level, timestamp FROM mood_history "
            "WHERE timestamp > ? ORDER BY id DESC LIMIT 7",
            (cutoff_7d,),
        ).fetchall()

        drug_rows = conn.execute(
            "SELECT result_json FROM drug_checks WHERE timestamp > ? ORDER BY id DESC LIMIT 10",
            (cutoff_30d,),
        ).fetchall()

        events = conn.execute(
            "SELECT event_type FROM health_graph WHERE timestamp > ? ORDER BY id DESC LIMIT 20",
            (cutoff_7d,),
        ).fetchall()
    finally:
        conn.close()

    scores   = [m["mood_score"] for m in moods if m["mood_score"] is not None] or [5.0]
    avg_mood = round(sum(scores) / len(scores), 1)

    if len(scores) >= 3:
        recent = sum(scores[:3]) / 3
        older  = sum(scores[3:]) / max(len(scores[3:]), 1)
        trend  = ("improving" if recent > older + 0.3
                  else "declining" if recent < older - 0.3
                  else "stable")
    else:
        trend = "insufficient_data"

    crisis_events    = [e for e in events if e["event_type"] == "crisis_detected"]
    distressed_moods = [m for m in moods if m["safety_level"] in ("DISTRESSED", "CRISIS")]

    recent_major = 0
    for row in drug_rows[:3]:
        try:
            interactions = json.loads(row["result_json"]) if row["result_json"] else []
            if isinstance(interactions, list):
                recent_major += sum(
                    1 for i in interactions
                    if isinstance(i, dict) and i.get("severity") == "major"
                )
        except Exception:
            pass

    current_score = moods[0]["mood_score"] if moods else 5.0
    current_level = moods[0]["safety_level"] if moods else "UNKNOWN"

    return {
        "timestamp": datetime.now().isoformat(),
        "mood": {
            "current":     current_score,
            "average_7d":  avg_mood,
            "trend":       trend,
            "level":       current_level,
            "sessions_7d": len(moods),
        },
        "safety": {
            "crisis_events_7d":       len(crisis_events),
            "distressed_sessions_7d": len(distressed_moods),
            "risk_level": (
                "HIGH"     if len(distressed_moods) >= 3 or len(crisis_events) > 0
                else "MODERATE" if len(distressed_moods) >= 1
                else "LOW"
            ),
        },
        "medications": {
            "checks_30d":               len(drug_rows),
            "major_interactions_found": recent_major,
            "alert":                    recent_major > 0,
        },
        "overall_health_score": calculate_health_score(avg_mood, len(distressed_moods), recent_major),
    }


def calculate_health_score(avg_mood: float, distressed_count: int, major_drug_interactions: int) -> float:
    mood_score   = (avg_mood / 10) * 50
    safety_score = max(0.0, 25.0 - (distressed_count * 5))
    drug_score   = max(0.0, 25.0 - (major_drug_interactions * 10))
    return round(min(100.0, max(0.0, mood_score + safety_score + drug_score)), 1)


def get_predictive_insights() -> list:
    snapshot = get_health_snapshot()
    mood     = snapshot["mood"]
    safety   = snapshot["safety"]
    meds     = snapshot["medications"]
    insights = []

    if mood["trend"] == "declining" and mood["average_7d"] < 6.0 and mood["sessions_7d"] >= 3:
        insights.append({
            "type":     "prediction",
            "priority": "high",
            "title":    "Burnout Risk Detected",
            "message":  (
                f"Your mood has been declining over {mood['sessions_7d']} sessions "
                f"(avg {mood['average_7d']}/10). Based on this pattern, burnout risk "
                f"is elevated in the next 48–72 hours."
            ),
            "factors": [
                f"Mood trend: {mood['trend']}",
                f"Average score: {mood['average_7d']}/10",
                f"Distressed sessions: {safety['distressed_sessions_7d']}",
            ],
            "action":     "Consider scheduling a break and speaking with Dr. Maya about stress management techniques.",
            "confidence": 0.72,
        })

    if meds["major_interactions_found"] > 0:
        insights.append({
            "type":     "alert",
            "priority": "critical",
            "title":    "Active Medication Risk",
            "message":  "A major drug interaction was found in your recent medication check. This requires immediate attention.",
            "factors":  [f"Major interactions: {meds['major_interactions_found']}"],
            "action":   "Consult your pharmacist or doctor before taking these medications together.",
            "confidence": 0.95,
        })

    if mood["trend"] == "improving" and mood["average_7d"] >= 7.0:
        insights.append({
            "type":     "positive",
            "priority": "low",
            "title":    "Wellness Improving",
            "message":  (
                f"Your mood has been improving. Your average this week is "
                f"{mood['average_7d']}/10 — keep doing what’s working."
            ),
            "factors": [f"Trend: {mood['trend']}", f"Score: {mood['average_7d']}/10"],
            "action":   "Identify what’s contributing to this improvement and continue it.",
            "confidence": 0.85,
        })

    if mood["sessions_7d"] < 2:
        insights.append({
            "type":     "info",
            "priority": "low",
            "title":    "More Data Needed",
            "message":  "Check in with Dr. Maya daily to enable accurate health predictions.",
            "factors":  [f"Sessions this week: {mood['sessions_7d']}"],
            "action":   "Regular check-ins improve prediction accuracy.",
            "confidence": 1.0,
        })

    return insights


def generate_care_plan() -> dict:
    snapshot = get_health_snapshot()
    mood     = snapshot["mood"]

    plan: dict = {
        "week_of":            datetime.now().strftime("%Y-%m-%d"),
        "overall_score":      snapshot["overall_health_score"],
        "focus_areas":        [],
        "daily_actions":      [],
        "check_in_frequency": "daily",
    }

    if mood["trend"] == "declining":
        plan["focus_areas"].append({
            "area":      "Mental Wellness",
            "priority":  "Primary",
            "rationale": "Mood trend is declining. Focus on stabilization this week.",
            "actions": [
                "Daily 5-minute breathing exercise",
                "Limit screen time before bed",
                "One meaningful social connection daily",
                "Journal 3 things you’re grateful for",
            ],
        })
        plan["check_in_frequency"] = "twice daily"
    elif mood["trend"] == "improving":
        plan["focus_areas"].append({
            "area":      "Maintaining Progress",
            "priority":  "Primary",
            "rationale": "You’re improving — protect this momentum.",
            "actions": [
                "Identify what’s working and continue",
                "Set one small weekly goal",
                "Reward yourself for progress",
            ],
        })
    else:
        plan["focus_areas"].append({
            "area":      "Steady State",
            "priority":  "Primary",
            "rationale": "Mood is stable. Build consistent healthy habits.",
            "actions": [
                "Maintain your current check-in routine",
                "Add one new wellness habit this week",
                "Connect with someone you trust",
            ],
        })

    if snapshot["medications"]["alert"]:
        plan["focus_areas"].append({
            "area":      "Medication Safety",
            "priority":  "Urgent",
            "rationale": "Active drug interaction detected.",
            "actions": [
                "Consult pharmacist before next dose",
                "Review all current medications",
                "Bring medication list to next doctor visit",
            ],
        })

    plan["daily_actions"] = [
        "Check in with Dr. Maya (5 min)",
        "8 glasses of water",
        "7–9 hours sleep",
        "10 minutes movement",
        "One mindful moment",
    ]

    return plan
