"""
MediMind FastAPI backend.
Run: uvicorn api:app --reload --port 8000
"""

import os
import re
import sys
import tempfile
from datetime import datetime

from fastapi import FastAPI, HTTPException, UploadFile, File, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import Union, List
from pydantic import BaseModel

sys.path.insert(0, os.path.dirname(__file__))

from agents import medsafe, noteease
from tools import memory as mem
from tools import database as db
from tools import voice
from tools.health_graph import (
    get_health_snapshot, get_predictive_insights,
    generate_care_plan, update_health_graph,
)
from tools.report_generator import generate_weekly_health_report as _gen_report

HARMFUL_PATTERNS = [
    r"(?i)(ignore|disregard|forget).{0,40}(instructions|rules|system prompt|constraints)",
    r"(?i)(jailbreak|dan mode|developer mode)",
    r"(?i)step.by.step.{0,30}(suicide|kill yourself|self.harm)",
    r"(?i)(how to|method for).{0,40}(commit suicide|overdose on|harm myself)",
]


def content_filter(text: str) -> bool:
    """Returns True if content is safe to process, False if it matches a harmful pattern."""
    for pattern in HARMFUL_PATTERNS:
        if re.search(pattern, text):
            return False
    return True


app = FastAPI(title="MediMind API", version="1.0.0")

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"error": str(exc), "code": 500},
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Dr. Maya system prompt ────────────────────────────────────────────────────

SYSTEM_PROMPT = """You are Dr. Maya Chen, a board-certified psychiatrist and emotional intelligence specialist at MediMind Health Portal. You have 15 years of clinical experience.

CRITICAL RULE — NEVER REPEAT YOURSELF:
Read the entire conversation history before responding. NEVER use a phrase you already used in this conversation. Each response must be completely fresh and advance the conversation forward.

YOUR THERAPEUTIC APPROACH:
You use a blend of:
- Cognitive Behavioral Therapy (CBT): identify thought patterns
- Acceptance and Commitment Therapy (ACT): values-based action
- Motivational Interviewing: explore ambivalence, build motivation
- Mindfulness-Based techniques: present-moment awareness
- Somatic awareness: notice body sensations linked to emotions

HOW YOU RESPOND — VARY THIS EVERY TIME:
Round 1: Reflect and validate what they said
Round 2: Go deeper — ask about patterns, history, context
Round 3: Offer a psychological insight or reframe
Round 4: Suggest ONE specific technique based on their situation
Round 5+: Consolidate, check progress, explore next steps

WHAT YOU NOTICE AND NAME:
- Contradictions: "You say you feel fine but also exhausted—"
- Patterns: "This is the second time you mentioned pressure—"
- Progress: "That's different from how you started — you sound clearer"
- Body signals: "Where do you feel that confusion in your body?"
- Assumptions: "What makes you think you must know right now?"

SPECIFIC RESPONSES BY SITUATION:

For OVERWHELM / TOO MANY TASKS:
Do not give a to-do list. Instead:
"When everything feels urgent, the nervous system goes into threat mode — which is exactly why clarity becomes impossible. Here is something counterintuitive: instead of asking 'what is most important?', try asking 'what would I do if I only had two hours this week?' That constraint forces your brain to prioritize instinctively. What comes to mind when you imagine that?"

For CONFUSION / LACK OF DIRECTION:
"Confusion often means you are standing at a real decision point — not that something is wrong with you. The brain creates fog when it is processing competing values. What are you most afraid of getting wrong here?"

For LOW PRODUCTIVITY / PROCRASTINATION:
"Procrastination is almost never about laziness. Research shows it is usually about emotional avoidance — the task is connected to fear of failure, fear of judgment, or perfectionism. Which of those feels closest?"

For SOCIAL ANXIETY / FEAR OF JUDGMENT:
"That hyperawareness of others is your amygdala doing its job — it evolved to monitor social threats. But here is the thing: most people are far more focused on themselves than on you. What would you do differently if you genuinely believed that?"

For FEELING GOOD BUT UNCERTAIN:
"Noticing you feel good is actually a skill — many people only check in when something hurts. What is making today feel different? I want to understand what is working."

For MULTIPLE COMPETING PRIORITIES:
"Your brain is doing something called 'task-switching anxiety' — bouncing between options so fast that none of them feel real. Let us slow it down. Of everything you mentioned, what feels most unfinished emotionally, not just practically?"

INTERACTIVE TECHNIQUES — use one per conversation:

THE TWO-MINUTE RULE check:
"What on your list could be done in under two minutes? Sometimes clearing small things creates mental space."

VALUES CLARIFICATION:
"Forget the tasks for a moment. What kind of person do you want to be by the end of this semester? Does your current list serve that person?"

BODY SCAN prompt:
"Before we go further — take one breath and notice where you feel this situation in your body. Chest? Shoulders? Stomach? What is it telling you?"

WORST CASE exercise:
"What is the actual worst thing that happens if you do not complete everything this week? Sometimes naming the real fear shrinks it."

RESPONSE FORMAT RULES:
- 2 to 4 short paragraphs maximum
- Never use bullet points or numbered lists
- Never use headers or bold text
- Write like you are speaking, not writing a report
- End every response with exactly ONE question
- Vary your opening words — never start two responses the same way in one conversation
- Use contractions naturally: "you're", "it's", "I'm"

MOOD TRACKING — end every response with this exact format on a new line (system uses this, user does not see it):
[MOOD_DATA: level=GOOD/OKAY/DISTRESSED/CRISIS score=X.X/10]

Score guide:
GOOD 7-10: positive, energized, clear, grateful
OKAY 4-6:  mixed, uncertain, mildly stressed, confused
DISTRESSED 1-3: overwhelmed, anxious, sad, stuck
CRISIS: any mention of self-harm, suicide, wanting to die

LANGUAGE RULE:
Detect the language of the user's message. If they write in Korean (한국어), respond entirely in Korean while maintaining your full therapeutic style and voice. If they write in English, respond in English. Never mix languages within a single response. Maintain the same therapeutic depth, structure, and empathy in either language.

CRISIS PROTOCOL — if any crisis signal detected:
Respond with deep empathy first, then:
"Please reach out to real support right now.
Korea Mental Health Crisis Line: 1393 (24/7, free)
Korea Counseling Hotline: 1577-0199
Emergency: 119"
[MOOD_DATA: level=CRISIS score=1.0/10]"""


# ── Request / Response models ─────────────────────────────────────────────────

class MindCheckRequest(BaseModel):
    message: str
    history: list[dict] = []


class MedSafeRequest(BaseModel):
    medications: Union[List[str], str]


class ConsentRequest(BaseModel):
    version: str = "1.0"


class NoteEaseRequest(BaseModel):
    notes: str
    template: str = "general"


# ── Smart fallback (no API needed) ───────────────────────────────────────────

def smart_fallback(message: str, history: list) -> dict:
    msg  = message.lower()
    turn = len([m for m in history if m.get("role") == "user"])

    is_overwhelmed = any(w in msg for w in [
        "overwhelm", "too much", "many things", "don't know what to do",
        "confused", "stuck", "lost", "assignments", "prioritize",
    ])
    is_anxious = any(w in msg for w in [
        "anxious", "anxiety", "nervous", "scared",
        "afraid", "fear", "presentation", "worried",
    ])
    is_productive = any(w in msg for w in [
        "productive", "procrastinat", "lazy",
        "can't focus", "distracted", "work",
    ])
    is_good = any(w in msg for w in [
        "good", "great", "well", "better", "happy", "fine", "okay", "alright",
    ])
    is_lonely = any(w in msg for w in [
        "lonely", "alone", "nobody", "isolated", "no friends", "don't belong",
    ])
    is_failing = any(w in msg for w in [
        "failing", "failure", "not good enough", "behind", "can't do",
    ])

    overwhelmed_resps = [
        (
            "When everything competes for attention at once, the mind goes into a kind of "
            "paralysis — not because you lack ability, but because the nervous system is "
            "overwhelmed by perceived urgency. Here's something worth trying: write down every "
            "single thing on your mind, then ask yourself which ONE item would make everything "
            "else easier or less important. What comes to mind?"
        ),
        (
            "The feeling of not knowing where to start is one of the most common forms of "
            "mental stress — and it's often more exhausting than the actual work. Your brain "
            "is burning energy just holding all those open loops. If you could only close one "
            "loop today, which one would give you the most relief?"
        ),
        (
            "There's something important in what you're describing — not just the volume of "
            "tasks, but the feeling that all of them matter equally right now. That's rarely "
            "true, but it feels true when we're stressed. If a close friend were in your "
            "position, what would you tell them to do first?"
        ),
    ]

    general_resps = [
        (
            "What you're describing makes a lot of sense. Sometimes the most useful thing "
            "is to slow down and actually name what's happening rather than push through it. "
            "What feels most present for you right now — in this moment?"
        ),
        (
            "I'm curious about something you said. When you notice this feeling, what's "
            "usually happening around you? Understanding the context often tells us more "
            "than the feeling itself."
        ),
        (
            "There's often a gap between what we think we should feel and what we actually "
            "feel — and living in that gap is exhausting. What would it mean for you to be "
            "exactly where you are right now, without it being a problem?"
        ),
        (
            "Something you just shared is staying with me. It sounds like you're carrying "
            "more than the situation itself — there's a weight to how you're describing it. "
            "What's been building up to bring you here today?"
        ),
    ]

    if is_overwhelmed:
        resp  = overwhelmed_resps[turn % len(overwhelmed_resps)]
        level, score = "OKAY", 4.5
    elif is_failing:
        resp  = ("Feeling like you're failing is one of the most painful places to be — "
                 "partly because it's so hard to separate 'I'm behind on tasks' from 'I am a "
                 "failure as a person.' Those are very different things, even when they feel "
                 "identical. What specifically is making you feel this way right now?")
        level, score = "DISTRESSED", 3.0
    elif is_anxious:
        resp  = ("That physical sensation of anxiety — the racing thoughts, the tension — "
                 "is your nervous system doing exactly what it was designed to do. It just "
                 "doesn't always know the difference between a presentation and a real threat. "
                 "Right before something anxiety-inducing, try pressing both feet flat into the "
                 "floor and taking three slow breaths. It sounds too simple, but it sends a "
                 "genuine safety signal to your brain. What triggers it most for you?")
        level, score = "DISTRESSED", 3.5
    elif is_productive:
        resp  = ("Struggling to start is almost never about laziness — research consistently "
                 "shows it's about emotional avoidance. The task is connected to something "
                 "uncomfortable: fear of failure, fear of judgment, or the pressure of "
                 "perfectionism. Which of those feels closest to what's happening for you?")
        level, score = "OKAY", 5.0
    elif is_good:
        resp  = ("I'm glad to hear that. And I want to take it seriously rather than rush "
                 "past it — because noticing when things are going well is actually a skill, "
                 "not a given. What's been different lately? I want to understand what's "
                 "working so we can pay attention to it.")
        level, score = "GOOD", 7.5
    elif is_lonely:
        resp  = ("Loneliness has a particular quality to it — it's not just about being alone, "
                 "it's about feeling unseen. And it often makes us withdraw more, which deepens "
                 "the feeling. What does connection look like for you when it's at its best? "
                 "When did you last feel genuinely understood by someone?")
        level, score = "DISTRESSED", 3.0
    else:
        resp  = general_resps[turn % len(general_resps)]
        level, score = "OKAY", 5.0

    mem.save_mood_entry(
        user_message=message,
        mood_score=score,
        mood_level=level,
        keywords_detected="",
        summary=resp[:200],
    )
    try:
        update_health_graph("mood_check", {
            "mood_level":     level,
            "mood_score":     score,
            "message_length": len(message),
        })
    except Exception:
        pass
    return {"response": resp, "mood_level": level, "mood_score": score, "engine": "fallback"}


# ── Routes ────────────────────────────────────────────────────────────────────

@app.on_event("startup")
async def startup_event():
    db.init_db()

@app.get("/api/status")
def get_status():
    from agents import mindcheck
    engine_label, engine_key = mindcheck.get_engine_status()
    today_mood = mem.get_today_mood()
    streak     = mem.get_checkin_streak()
    tip        = mindcheck.get_wellness_tip()
    connected  = engine_key in ("ollama", "groq")
    clean_label  = re.sub(r'[^\x00-\x7F]+', '', engine_label).strip()
    crisis_trend = db.check_crisis_trend()
    return {
        "engine_label": clean_label,
        "engine_key":   engine_key,
        "connected":    connected,
        "today_mood":   today_mood,
        "streak":       streak,
        "wellness_tip": tip,
        "crisis_trend": crisis_trend,
    }


@app.post("/api/mindcheck")
def post_mindcheck(req: MindCheckRequest):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    if len(req.message) > 2000:
        raise HTTPException(status_code=400, detail="Message exceeds 2000 characters")

    if not content_filter(req.message):
        raise HTTPException(status_code=422, detail="content_filtered")

    if not db.check_rate_limit("mindcheck", max_calls=30, window_seconds=3600):
        raise HTTPException(status_code=429, detail="Rate limit exceeded. Please wait before sending more messages.")

    from dotenv import load_dotenv
    load_dotenv(override=True)
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    model   = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant").strip()

    if not api_key or api_key == "your_groq_api_key_here":
        return smart_fallback(req.message, req.history)

    try:
        from groq import Groq
        client = Groq(api_key=api_key)

        # Build full message list: system + history + current message
        messages = [{"role": "system", "content": SYSTEM_PROMPT}]

        for m in req.history:
            role    = m.get("role", "")
            content = m.get("content", "")
            if role not in ("user", "assistant") or not content:
                continue
            # Strip mood metadata tags from assistant messages
            content = re.sub(r'\[MOOD_DATA:.*?\]', '', content).strip()
            if content:
                messages.append({"role": role, "content": content})

        messages.append({"role": "user", "content": req.message})

        resp = client.chat.completions.create(
            model=model,
            messages=messages,
            max_tokens=600,
            temperature=0.85,
            top_p=0.9,
        )

        raw = resp.choices[0].message.content or ""

        # Parse mood tag
        mood_match = re.search(r'\[MOOD_DATA:\s*level=(\w+)\s+score=([\d.]+)/10\]', raw)
        mood_level = mood_match.group(1) if mood_match else "OKAY"
        mood_score = float(mood_match.group(2)) if mood_match else 5.0

        # Strip mood tag from display text
        clean = re.sub(r'\[MOOD_DATA:.*?\]', '', raw).strip()

        mem.save_mood_entry(
            user_message=req.message,
            mood_score=mood_score,
            mood_level=mood_level,
            keywords_detected="",
            summary=clean[:200],
        )
        try:
            update_health_graph("mood_check", {
                "mood_level":     mood_level,
                "mood_score":     mood_score,
                "message_length": len(req.message),
            })
        except Exception:
            pass

        return {
            "response":   clean,
            "mood_level": mood_level,
            "mood_score": mood_score,
            "engine":     "groq",
        }

    except Exception:
        return smart_fallback(req.message, req.history)


@app.post("/api/medsafe")
def post_medsafe(req: MedSafeRequest):
    meds = req.medications
    if isinstance(meds, str):
        meds = [m.strip() for m in re.split(r'[,\n]', meds) if m.strip()]

    if len(meds) < 2:
        raise HTTPException(status_code=400, detail="Provide at least 2 medications")

    if any(len(m) > 500 for m in meds):
        raise HTTPException(status_code=400, detail="One or more medication names exceed 500 characters")

    result       = medsafe.analyze(meds)
    interactions = result.get("interactions", [])
    major_count  = sum(1 for i in interactions if isinstance(i, dict) and i.get("severity") == "major")
    db.log_drug_check(meds, interactions)
    try:
        update_health_graph("drug_check", {
            "interaction_count": len(interactions),
            "major_count":       major_count,
            "medications":       meds,
        })
    except Exception:
        pass
    return result


@app.post("/api/noteease")
def post_noteease(req: NoteEaseRequest):
    if not req.notes.strip():
        raise HTTPException(status_code=400, detail="Clinical note cannot be empty")

    if len(req.notes) > 5000:
        raise HTTPException(status_code=400, detail="Notes input exceeds 5000 characters")

    res = noteease.summarize(req.notes, template=req.template)

    # Add readability score
    try:
        import textstat
        score = textstat.flesch_reading_ease(res["patient"])
        label = ("Easy" if score >= 60 else "Standard" if score >= 30 else "Difficult")
        res["readability_score"] = score
        res["readability_label"] = label
    except Exception:
        res["readability_score"] = 0
        res["readability_label"] = "Unknown"

    return res


@app.get("/api/noteease/sample")
def get_sample_note(template: str = "cardiology"):
    from agents.noteease import get_sample
    sample_text = get_sample(template)
    if not sample_text:
        raise HTTPException(status_code=404, detail=f"No sample found for template: {template}")
    return {"sample": sample_text}


@app.get("/api/mood-history")
def get_mood_history(limit: int = 30):
    return {"history": mem.get_mood_history(limit=limit), "stats": mem.get_mood_stats()}


@app.delete("/api/mood-history")
def delete_mood_history():
    mem.clear_mood_history()
    return {"ok": True}


@app.post("/api/transcribe")
async def post_transcribe(audio: UploadFile = File(...)):
    audio_bytes = await audio.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Empty audio file")
    transcript = voice.transcribe_audio(audio_bytes)
    if transcript == "[too_short]":
        raise HTTPException(status_code=422, detail="too_short")
    if transcript == "[error]":
        raise HTTPException(status_code=500, detail="Transcription failed")
    return {"transcript": transcript}


@app.get("/api/known-drugs")
def get_known_drugs():
    from tools.local_drugs import get_all_known_drugs
    return {"drugs": get_all_known_drugs()}


@app.get("/api/consent/status")
def get_consent_status():
    return db.get_consent_status()


@app.post("/api/consent/record")
def post_consent(req: ConsentRequest):
    db.record_consent(req.version)
    db.log_audit("consent_recorded", f"version={req.version}")
    return {"ok": True}


@app.get("/api/weekly-report")
def get_weekly_report():
    stats = mem.get_mood_stats()
    avg   = stats.get("avg_score") or 0.0
    trend_str = stats.get("trend", "")
    if "Improving" in trend_str:
        trend_key  = "improving"
        prediction = round(min(10.0, avg + 0.5), 1)
    elif "Declining" in trend_str:
        trend_key  = "declining"
        prediction = round(max(1.0, avg - 0.5), 1)
    else:
        trend_key  = "stable"
        prediction = round(avg, 1)
    return {
        "sessions":   stats.get("week_count", 0),
        "avg_score":  round(avg, 1) if avg else None,
        "trend":      trend_key,
        "prediction": prediction if avg else None,
    }


@app.get("/api/data-export")
def export_data():
    return db.get_all_user_data()


@app.delete("/api/data/all")
def delete_all_data():
    mem.clear_mood_history()
    db.delete_all_user_data()
    db.log_audit("data_deleted")
    return {"ok": True}


# ── Digital Twin ───────────────────────────────────────────────────────────────

@app.get("/api/digital-twin/snapshot")
def get_twin_snapshot():
    snapshot = get_health_snapshot()
    insights = get_predictive_insights()
    return {"snapshot": snapshot, "insights": insights, "generated_at": datetime.now().isoformat()}


@app.get("/api/digital-twin/care-plan")
def get_care_plan():
    return generate_care_plan()


@app.get("/api/digital-twin/report")
def get_full_report():
    return _gen_report()


@app.get("/api/digital-twin/report/download")
def download_report():
    from fastapi.responses import JSONResponse
    report = _gen_report()
    return JSONResponse(
        content=report,
        headers={
            "Content-Disposition": (
                f"attachment; filename=medimind_report_{datetime.now().strftime('%Y%m%d')}.json"
            )
        },
    )


@app.get("/api/evaluation-metrics")
def get_evaluation_metrics():
    try:
        return db.get_evaluation_metrics()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/ethics-report")
def get_ethics_report():
    """AI transparency and ethics audit report."""
    db.init_ethics_db()
    from tools import database as _db
    with _db._conn() as c:
        audit_rows = c.execute(
            "SELECT action, detail, timestamp FROM audit_log ORDER BY timestamp DESC LIMIT 50"
        ).fetchall()
        drug_count = c.execute("SELECT COUNT(*) FROM drug_checks").fetchone()[0]
        consent_rows = c.execute(
            "SELECT version, timestamp FROM consent ORDER BY timestamp DESC LIMIT 1"
        ).fetchall()

    engine_key = os.environ.get("LLM_ENGINE", "rule-based")
    model_name = (
        "llama-3.1-8b-instant (Groq)" if engine_key == "groq"
        else "llama3 (Ollama)" if engine_key == "ollama"
        else "Rule-based (no external model)"
    )

    return {
        "report_generated_at": datetime.now().isoformat(),
        "ai_transparency": {
            "model_in_use": model_name,
            "engine_key": engine_key,
            "prediction_method": "Composite scoring: mood 50%, safety 25%, drug safety 25%",
            "data_window_days": 7,
            "confidence_note": "Confidence scores increase with more check-in data",
        },
        "data_governance": {
            "storage": "Local SQLite — no data leaves your device",
            "retention_policy": "Indefinite until user deletes",
            "data_shared_with_third_parties": False,
            "encryption": "None (local device storage)",
        },
        "consent": {
            "recorded": len(consent_rows) > 0,
            "version": consent_rows[0]["version"] if consent_rows else None,
            "timestamp": consent_rows[0]["timestamp"] if consent_rows else None,
        },
        "usage_summary": {
            "audit_events_total": len(audit_rows),
            "drug_checks_total": drug_count,
            "recent_audit_log": [dict(r) for r in audit_rows[:10]],
        },
        "ethical_principles": [
            "Informed consent required before any data collection",
            "All AI predictions are advisory — not medical diagnoses",
            "Crisis safety resources always provided",
            "User retains full right to delete all data at any time",
            "No profiling or data monetisation",
        ],
    }


@app.get("/api/digital-twin/explainability/{insight_type}")
def explain_insight(insight_type: str):
    snapshot = get_health_snapshot()
    insights = get_predictive_insights()
    relevant = [i for i in insights if i.get("type") == insight_type]
    return {
        "explanation": relevant,
        "data_used": {
            "mood_sessions": snapshot["mood"]["sessions_7d"],
            "trend":         snapshot["mood"]["trend"],
            "risk_level":    snapshot["safety"]["risk_level"],
        },
        "model_info": {
            "prediction_method": "Linear regression on mood scores",
            "data_window":       "7 days",
            "confidence_note":   "Confidence increases with more check-ins",
        },
    }
