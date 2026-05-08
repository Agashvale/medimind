"""
MediMind Health Portal — Professional Medical SaaS
"""

import re
import sys
import os

import streamlit as st
import pandas as pd
import plotly.graph_objects as go
from datetime import datetime

sys.path.insert(0, os.path.dirname(__file__))

from agents import mindcheck, medsafe, noteease
from tools import memory as mem
from tools.local_drugs import get_all_known_drugs
from tools import voice
from audio_recorder_streamlit import audio_recorder

# ── Page config ────────────────────────────────────────────────────────────────
st.set_page_config(
    page_title="MediMind",
    page_icon=None,
    layout="wide",
    initial_sidebar_state="expanded",
)

# ── Design System CSS ──────────────────────────────────────────────────────────
st.markdown("""
<style>
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=DM+Mono:wght@400;500&family=Playfair+Display:wght@600;700&display=swap');

*, *::before, *::after { box-sizing: border-box; margin: 0; }

:root {
  --bg:          #F5F6FA;
  --surface:     #FFFFFF;
  --surface-2:   #F8F9FC;
  --border:      #E4E7EE;
  --border-2:    #CDD2DF;
  --navy:        #0B1F3A;
  --navy-80:     #1A3357;
  --blue:        #1B5EAB;
  --blue-light:  #EBF2FF;
  --blue-mid:    #D0E3FF;
  --green:       #0A6B4B;
  --green-light: #E6F5EF;
  --red:         #B91C1C;
  --red-light:   #FEF2F2;
  --amber:       #92400E;
  --amber-light: #FFFBEB;
  --text-primary:   #0B1F3A;
  --text-secondary: #4B5772;
  --text-muted:     #8A93A8;
  --font-sans:    'DM Sans', system-ui, sans-serif;
  --font-mono:    'DM Mono', monospace;
  --font-display: 'Playfair Display', Georgia, serif;
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --shadow-sm: 0 1px 3px rgba(11,31,58,0.06), 0 1px 2px rgba(11,31,58,0.04);
  --shadow-md: 0 4px 12px rgba(11,31,58,0.08), 0 2px 4px rgba(11,31,58,0.04);
}

/* ── Base ── */
.stApp {
  background: var(--bg) !important;
  font-family: var(--font-sans) !important;
}
.block-container { padding: 0 !important; max-width: 100% !important; }
#MainMenu, footer, header { visibility: hidden; }
.stDeployButton { display: none; }

/* ── Sidebar ── */
section[data-testid="stSidebar"] {
  background: var(--navy) !important;
  border-right: 1px solid rgba(255,255,255,0.06) !important;
}
section[data-testid="stSidebar"] > div { padding: 0 !important; }
section[data-testid="stSidebar"] hr {
  border-color: rgba(255,255,255,0.08) !important;
  margin: 0 !important;
}
section[data-testid="stSidebar"] p,
section[data-testid="stSidebar"] span,
section[data-testid="stSidebar"] div { font-family: var(--font-sans) !important; }
section[data-testid="stSidebar"] .stButton > button {
  background: rgba(255,255,255,0.06) !important;
  color: #C8D6E8 !important;
  border: 1px solid rgba(255,255,255,0.1) !important;
  font-size: 12px !important;
  border-radius: var(--radius-sm) !important;
}
section[data-testid="stSidebar"] .stButton > button:hover {
  background: rgba(255,255,255,0.12) !important;
}

/* ── Tabs ── */
.stTabs [data-baseweb="tab-list"] {
  background: var(--surface) !important;
  border-bottom: 1px solid var(--border) !important;
  padding: 0 32px !important;
  gap: 0 !important;
  box-shadow: none !important;
  border-radius: 0 !important;
  margin-bottom: 0 !important;
}
.stTabs [data-baseweb="tab"] {
  font-family: var(--font-sans) !important;
  font-size: 12px !important;
  font-weight: 600 !important;
  color: var(--text-muted) !important;
  padding: 14px 28px !important;
  border-bottom: 2px solid transparent !important;
  background: transparent !important;
  border-radius: 0 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.08em !important;
  transition: all 0.15s !important;
}
.stTabs [aria-selected="true"] {
  color: var(--blue) !important;
  border-bottom: 2px solid var(--blue) !important;
  background: transparent !important;
  box-shadow: none !important;
}
.stTabs [data-baseweb="tab-panel"] { padding-top: 0 !important; }

/* ── Buttons ── */
.stButton > button {
  font-family: var(--font-sans) !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  border-radius: var(--radius-md) !important;
  border: 1px solid var(--border) !important;
  background: var(--surface) !important;
  color: var(--text-primary) !important;
  padding: 8px 18px !important;
  transition: all 0.15s ease !important;
}
.stButton > button:hover {
  border-color: var(--blue) !important;
  color: var(--blue) !important;
  background: var(--blue-light) !important;
}
.stButton > button[kind="primary"] {
  background: var(--navy) !important;
  color: white !important;
  border: none !important;
  box-shadow: var(--shadow-sm) !important;
}
.stButton > button[kind="primary"]:hover {
  background: var(--navy-80) !important;
  box-shadow: var(--shadow-md) !important;
  transform: translateY(-1px) !important;
}

/* ── Inputs ── */
.stTextInput input, .stTextArea textarea {
  font-family: var(--font-sans) !important;
  font-size: 14px !important;
  border: 1px solid var(--border) !important;
  border-radius: var(--radius-md) !important;
  background: var(--surface) !important;
  color: var(--text-primary) !important;
  padding: 10px 14px !important;
  transition: border 0.15s, box-shadow 0.15s !important;
}
.stTextInput input:focus, .stTextArea textarea:focus {
  border-color: var(--blue) !important;
  box-shadow: 0 0 0 3px rgba(27,94,171,0.1) !important;
  outline: none !important;
}

/* ── Radio / Toggle ── */
.stRadio label, .stToggle label {
  font-family: var(--font-sans) !important;
  font-size: 13px !important;
  color: var(--text-secondary) !important;
  font-weight: 500 !important;
}
.stToggle > label > div:first-child > div {
  background: var(--blue) !important;
}

/* ── Multiselect ── */
.stMultiSelect [data-baseweb="tag"] {
  background: var(--blue-light) !important;
  color: var(--blue) !important;
  border-radius: var(--radius-sm) !important;
  font-family: var(--font-sans) !important;
  font-size: 12px !important;
  font-weight: 500 !important;
}

/* ── Chat messages ── */
div[data-testid="stChatMessage"] {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  padding: 4px 20px !important;
}
div[data-testid="stChatMessage"] p {
  font-family: var(--font-sans) !important;
  font-size: 14px !important;
  line-height: 1.7 !important;
  color: var(--text-primary) !important;
}

/* ── Metrics ── */
[data-testid="stMetric"] {
  background: var(--surface-2) !important;
  border: 1px solid var(--border) !important;
  border-radius: var(--radius-md) !important;
  padding: 12px 14px !important;
}
[data-testid="stMetricValue"] {
  font-family: var(--font-display) !important;
  font-size: 22px !important;
  font-weight: 700 !important;
  color: var(--blue) !important;
}
[data-testid="stMetricLabel"] {
  font-family: var(--font-sans) !important;
  font-size: 10px !important;
  font-weight: 700 !important;
  letter-spacing: 0.08em !important;
  text-transform: uppercase !important;
  color: var(--text-muted) !important;
}

/* ── Scrollbar ── */
::-webkit-scrollbar { width: 4px; height: 4px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--border-2); border-radius: 4px; }

/* ── Utility ── */
.label {
  font-family: var(--font-sans);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text-muted);
}
.mono { font-family: var(--font-mono); font-size: 12px; }
.status-dot {
  display: inline-block;
  width: 7px; height: 7px;
  border-radius: 50%;
  background: #22C55E;
  animation: pulse-dot 2.5s infinite;
  vertical-align: middle;
  margin-right: 5px;
}
@keyframes pulse-dot {
  0%,100% { opacity:1; box-shadow: 0 0 0 0 rgba(34,197,94,0.4); }
  60%      { opacity:0.9; box-shadow: 0 0 0 5px rgba(34,197,94,0); }
}
.tab-content { padding: 28px 32px; }
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}
.section-title {
  font-family: var(--font-sans);
  font-size: 10px; font-weight: 700;
  letter-spacing: 0.1em; text-transform: uppercase;
  color: var(--text-muted); margin-bottom: 10px;
}
</style>
""", unsafe_allow_html=True)


# ── Pre-fetch ──────────────────────────────────────────────────────────────────
_engine_label, _engine_key = mindcheck.get_engine_status()
_today_mood  = mem.get_today_mood()
_streak      = mem.get_checkin_streak()
_tip         = mindcheck.get_wellness_tip()
_connected   = _engine_key in ("ollama", "groq")


# ── Sidebar ────────────────────────────────────────────────────────────────────
with st.sidebar:

    # Wordmark
    st.markdown("""
    <div style="padding:22px 20px 16px;border-bottom:1px solid rgba(255,255,255,0.07)">
      <div style="font-family:'Playfair Display',serif;font-size:18px;
      font-weight:700;color:#FFFFFF;letter-spacing:-0.3px">MediMind</div>
      <div style="font-size:11px;color:#3D5475;font-weight:400;margin-top:3px">
        AI Health Portal
      </div>
    </div>
    """, unsafe_allow_html=True)

    # System status
    _sc = "#22C55E" if _connected else "#F59E0B"
    _st = "Active" if _connected else "Limited Mode"
    st.markdown(f"""
    <div style="padding:14px 20px;border-bottom:1px solid rgba(255,255,255,0.06)">
      <div class="label" style="color:#3D5475;margin-bottom:8px">System</div>
      <div style="display:flex;align-items:center;gap:7px">
        <span style="width:7px;height:7px;border-radius:50%;
        background:{_sc};display:inline-block;flex-shrink:0"></span>
        <span style="font-size:12px;font-weight:600;
        color:{_sc};font-family:'DM Sans',sans-serif">{_st}</span>
        <span style="font-size:11px;color:#3D5475;
        font-family:'DM Mono',monospace;margin-left:2px">
          {_engine_label}
        </span>
      </div>
    </div>
    """, unsafe_allow_html=True)

    # Today's wellness
    st.markdown("""
    <div style="padding:14px 20px;border-bottom:1px solid rgba(255,255,255,0.06)">
      <div class="label" style="color:#3D5475;margin-bottom:10px">
        Today's Wellness
      </div>
    """, unsafe_allow_html=True)

    if _today_mood:
        _lv = _today_mood["mood_level"]
        _lv_color = {
            "GOOD": "#22C55E", "NORMAL": "#22C55E",
            "OKAY": "#F59E0B", "CONCERN": "#F59E0B",
            "DISTRESSED": "#F97316", "CRISIS": "#EF4444",
        }.get(_lv, "#8A93A8")
        st.markdown(
            f'<div style="display:flex;align-items:baseline;gap:6px">'
            f'<span style="font-family:\'Playfair Display\',serif;'
            f'font-size:26px;font-weight:700;color:{_lv_color};line-height:1">'
            f'{_today_mood["mood_score"]}</span>'
            f'<span style="font-size:11px;color:#3D5475">/10</span></div>'
            f'<div style="font-size:11px;font-weight:600;color:{_lv_color};'
            f'margin-top:4px;letter-spacing:0.04em">{_lv}</div>',
            unsafe_allow_html=True,
        )
    else:
        st.markdown(
            '<div style="font-size:12px;color:#3D5475">No check-in today</div>',
            unsafe_allow_html=True,
        )

    if _streak > 0:
        st.markdown(
            f'<div style="font-size:11px;color:#F59E0B;font-weight:600;'
            f'margin-top:6px">{_streak}-day streak</div>',
            unsafe_allow_html=True,
        )
    st.markdown('</div>', unsafe_allow_html=True)

    # Modules nav
    st.markdown("""
    <div style="padding:12px 20px 4px">
      <div class="label" style="color:#3D5475;margin-bottom:8px">Modules</div>
    </div>
    """, unsafe_allow_html=True)
    for _name, _desc in [
        ("MindCheck", "Mental Health"),
        ("MedSafe",   "Drug Safety"),
        ("NoteEase",  "Clinical Notes"),
    ]:
        st.markdown(
            f'<div style="padding:7px 20px">'
            f'<div style="font-size:13px;font-weight:500;color:#C8D6E8">{_name}</div>'
            f'<div style="font-size:11px;color:#3D5475;margin-top:1px">{_desc}</div>'
            f'</div>',
            unsafe_allow_html=True,
        )

    # Clinical tip
    st.markdown(
        f'<div style="padding:14px 20px;border-top:1px solid rgba(255,255,255,0.06);'
        f'border-bottom:1px solid rgba(255,255,255,0.06);margin-top:8px">'
        f'<div class="label" style="color:#3D5475;margin-bottom:7px">Clinical Tip</div>'
        f'<div style="font-size:12px;color:#5B7198;line-height:1.6;font-style:italic">'
        f'"{_tip}"</div></div>',
        unsafe_allow_html=True,
    )

    # Emergency
    st.markdown("""
    <div style="padding:14px 20px">
      <div class="label" style="color:#7F1D1D;margin-bottom:9px">
        Emergency — Korea
      </div>
      <div style="font-size:12px;line-height:2.2;font-family:'DM Mono',monospace">
        <div style="color:#FCA5A5;font-weight:500">Crisis Line&nbsp;&nbsp;<strong>1393</strong>
          <span style="color:#7F1D1D;font-size:10px">&nbsp;24/7</span>
        </div>
        <div style="color:#FCA5A5;font-weight:500">Counseling&nbsp;&nbsp;<strong>1577-0199</strong></div>
        <div style="color:#FCA5A5;font-weight:500">Emergency&nbsp;&nbsp;<strong>119</strong></div>
      </div>
    </div>
    """, unsafe_allow_html=True)


# ── Page header ────────────────────────────────────────────────────────────────
_status_color = "#22C55E" if _connected else "#F59E0B"
_status_label = _engine_label.upper()
st.markdown(
    f'<div style="background:var(--navy);padding:18px 32px;'
    f'display:flex;justify-content:space-between;align-items:center;'
    f'border-bottom:1px solid rgba(255,255,255,0.07)">'
    f'<div>'
    f'<div style="font-family:\'Playfair Display\',serif;font-size:20px;'
    f'font-weight:700;color:#FFFFFF;letter-spacing:-0.2px">'
    f'MediMind Health Portal</div>'
    f'<div style="font-size:12px;color:#5B7198;margin-top:2px">'
    f'AI-assisted wellness — mental health, medication safety &amp; clinical documentation'
    f'</div></div>'
    f'<div style="display:flex;align-items:center;gap:7px;'
    f'background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.09);'
    f'border-radius:8px;padding:7px 14px">'
    f'<span style="width:7px;height:7px;border-radius:50%;background:{_status_color};'
    f'display:inline-block"></span>'
    f'<span style="font-size:11px;font-weight:600;color:{_status_color};'
    f'font-family:\'DM Mono\',monospace;letter-spacing:0.06em">{_status_label}</span>'
    f'</div></div>',
    unsafe_allow_html=True,
)

st.markdown(
    '<div style="background:#FFFBEB;border-bottom:1px solid #FDE68A;'
    'padding:8px 32px;font-size:12px;color:#78350F;'
    'display:flex;align-items:center;gap:6px">'
    '<strong>Medical Disclaimer:</strong>&nbsp;'
    'MediMind provides informational support only and does not constitute medical advice, '
    'diagnosis, or treatment. Always consult a qualified healthcare professional.'
    '</div>',
    unsafe_allow_html=True,
)


# ── Tabs ───────────────────────────────────────────────────────────────────────
tab1, tab2, tab3 = st.tabs(["MindCheck", "MedSafe", "NoteEase"])


# ══════════════════════════════════════════════════════════════════════════════
# TAB 1 — MINDCHECK
# ══════════════════════════════════════════════════════════════════════════════
with tab1:

    # ── Session state ──
    for _k, _v in [
        ("mc_messages",         []),
        ("mc_mood_level",       None),
        ("mc_mood_score",       None),
        ("mc_quick_input",      ""),
        ("voice_mode",          False),
        ("voice_auto_speak",    True),
        ("voice_speak_pending", False),
        ("voice_last_audio_hash", 0),
    ]:
        if _k not in st.session_state:
            st.session_state[_k] = _v

    # ── Auto-play TTS if pending ──
    if st.session_state.voice_speak_pending and st.session_state.voice_auto_speak:
        _a_msgs = [m for m in st.session_state.mc_messages if m["role"] == "assistant"]
        if _a_msgs:
            _ab64 = voice.text_to_speech(_a_msgs[-1]["content"])
            if _ab64:
                st.markdown(voice.get_audio_player(_ab64), unsafe_allow_html=True)
        st.session_state.voice_speak_pending = False

    # ── Process quick-mood click ──
    if st.session_state.mc_quick_input:
        _qi = st.session_state.mc_quick_input
        st.session_state.mc_quick_input = ""
        st.session_state.mc_messages.append({"role": "user", "content": _qi})
        with st.spinner("Connecting with Dr. Maya..."):
            _r, _ml, _ms, _kw, _eng = mindcheck.respond(
                _qi, st.session_state.mc_messages[:-1]
            )
        st.session_state.mc_messages.append({"role": "assistant", "content": _r})
        st.session_state.mc_mood_level = _ml
        st.session_state.mc_mood_score = _ms
        if st.session_state.voice_mode:
            st.session_state.voice_speak_pending = True
        st.rerun()

    st.markdown('<div class="tab-content">', unsafe_allow_html=True)

    # ── Crisis banner ──
    if st.session_state.mc_mood_level == "CRISIS":
        st.markdown("""
        <div style="background:#FEF2F2;border:1px solid #DC2626;
        border-left:4px solid #DC2626;border-radius:14px;
        padding:20px 24px;margin-bottom:20px">
          <div style="font-size:11px;font-weight:700;color:#B91C1C;
          letter-spacing:0.1em;text-transform:uppercase;margin-bottom:6px">
            Crisis Alert
          </div>
          <div style="font-size:15px;font-weight:600;color:#0B1F3A;margin-bottom:6px">
            You are not alone.
          </div>
          <div style="font-size:14px;color:#4B5772;line-height:1.6;margin-bottom:14px">
            Dr. Maya is concerned and real support is available right now.
            Please reach out to a professional.
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:20px;
          font-family:'DM Mono',monospace;font-size:13px;font-weight:600;color:#B91C1C">
            <span>Crisis Line: 1393 (24/7, free)</span>
            <span>Counseling: 1577-0199</span>
            <span>Emergency: 119</span>
          </div>
        </div>
        """, unsafe_allow_html=True)
        _cc1, _cc2 = st.columns(2)
        with _cc1:
            if st.button("Continue talking with Dr. Maya",
                         use_container_width=True, key="crisis_cont"):
                st.session_state.mc_mood_level = "DISTRESSED"
                st.rerun()
        with _cc2:
            st.link_button("Call 1393 Now", "tel:1393", use_container_width=True)

    # ── 2-column layout ──
    col_chat, col_journal = st.columns([3, 2], gap="large")

    # ━━━ CHAT COLUMN ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    with col_chat:

        # Doctor header
        st.markdown(
            '<div style="background:var(--navy);border-radius:14px 14px 0 0;'
            'padding:16px 20px;display:flex;align-items:center;'
            'justify-content:space-between">'
            '<div>'
            '<div style="font-family:\'Playfair Display\',serif;font-size:17px;'
            'font-weight:600;color:#FFFFFF">Dr. Maya Chen, MD</div>'
            '<div style="font-size:11px;color:#5B7198;margin-top:3px;">'
            'Psychiatrist &middot; Emotional Intelligence Specialist &middot; '
            '15 years experience</div>'
            '</div>'
            '<div style="display:flex;align-items:center;gap:6px;'
            'background:rgba(34,197,94,0.12);border:1px solid rgba(34,197,94,0.25);'
            'border-radius:20px;padding:5px 12px">'
            '<span class="status-dot"></span>'
            '<span style="font-size:11px;font-weight:600;color:#22C55E;'
            'font-family:\'DM Mono\',monospace;letter-spacing:0.04em">ONLINE</span>'
            '</div></div>',
            unsafe_allow_html=True,
        )

        # Voice controls bar
        _vc1, _vc2, _vc3 = st.columns([2, 2, 3])
        with _vc1:
            _new_vm = st.toggle(
                "Voice Mode",
                value=st.session_state.voice_mode,
                key="vm_toggle",
            )
            if _new_vm != st.session_state.voice_mode:
                st.session_state.voice_mode = _new_vm
                if not _new_vm:
                    st.markdown(voice.stop_speaking(), unsafe_allow_html=True)
                st.rerun()
        with _vc2:
            if st.session_state.voice_mode:
                _new_as = st.toggle(
                    "Auto-Speak",
                    value=st.session_state.voice_auto_speak,
                    key="as_toggle",
                )
                if _new_as != st.session_state.voice_auto_speak:
                    st.session_state.voice_auto_speak = _new_as
                    if not _new_as:
                        st.markdown(voice.stop_speaking(), unsafe_allow_html=True)
                    st.rerun()
        with _vc3:
            if st.session_state.voice_mode:
                st.markdown(
                    '<p style="font-size:12px;color:var(--blue);font-weight:500;'
                    'padding-top:0.4rem;">Voice active — Chrome recommended</p>',
                    unsafe_allow_html=True,
                )

        # Chat body wrapper
        st.markdown(
            '<div style="background:var(--surface);border:1px solid var(--border);'
            'border-top:none;border-radius:0 0 14px 14px;padding:12px 4px 8px;'
            'box-shadow:var(--shadow-sm)">',
            unsafe_allow_html=True,
        )

        # Quick check-in row
        st.markdown(
            '<div style="padding:0 14px 8px">'
            '<div class="section-title" style="margin-bottom:8px">Quick Check-in</div>'
            '</div>',
            unsafe_allow_html=True,
        )
        _qcols = st.columns(5)
        _quick_opts = [
            ("Feeling Well",  "I'm feeling really well today — things are going well!"),
            ("Good",          "I'm feeling pretty good today."),
            ("Okay",          "I'm feeling okay, just going through the motions."),
            ("Stressed",      "I'm feeling stressed and overwhelmed right now."),
            ("Low",           "I'm feeling sad and really low today."),
        ]
        for _idx, (_lbl, _txt) in enumerate(_quick_opts):
            with _qcols[_idx]:
                if st.button(_lbl, key=f"qb_{_lbl}", use_container_width=True):
                    st.session_state.mc_quick_input = _txt
                    st.rerun()

        # Voice mic recorder
        if st.session_state.voice_mode:
            st.markdown(
                '<div style="background:var(--surface-2);border:1px solid var(--border);'
                'border-radius:var(--radius-md);padding:14px 18px;margin:8px 14px;'
                'text-align:center">',
                unsafe_allow_html=True,
            )
            st.markdown(
                '<div class="section-title" style="margin-bottom:10px">'
                'Voice Input — Whisper AI Transcription</div>',
                unsafe_allow_html=True,
            )
            _audio_bytes = audio_recorder(
                pause_threshold=2.0,
                sample_rate=16_000,
                text="",
                recording_color="#B91C1C",
                neutral_color="#0B1F3A",
                icon_name="microphone",
                icon_size="2x",
                key="audio_rec",
            )
            st.markdown(
                '<p style="font-size:11px;color:var(--text-muted);margin-top:6px;">'
                'Click to record &mdash; pause 2 seconds to send</p>'
                '</div>',
                unsafe_allow_html=True,
            )
            if _audio_bytes:
                _ahash = hash(_audio_bytes)
                if _ahash != st.session_state.voice_last_audio_hash:
                    st.session_state.voice_last_audio_hash = _ahash
                    with st.spinner("Transcribing..."):
                        _vtext = voice.transcribe_audio(_audio_bytes)
                    if _vtext == "[too_short]":
                        st.warning("Recording too short — hold while speaking, then pause.")
                        st.stop()
                    elif _vtext == "[error]":
                        st.error("Could not transcribe. Please try again.")
                        st.stop()
                    elif _vtext:
                        st.session_state.mc_messages.append(
                            {"role": "user", "content": _vtext}
                        )
                        with st.spinner("Connecting with Dr. Maya..."):
                            _r, _ml, _ms, _kw, _eng = mindcheck.respond(
                                _vtext, st.session_state.mc_messages[:-1]
                            )
                        st.session_state.mc_messages.append(
                            {"role": "assistant", "content": _r}
                        )
                        st.session_state.mc_mood_level = _ml
                        st.session_state.mc_mood_score = _ms
                        st.session_state.voice_speak_pending = True
                        st.rerun()

        # Chat history
        _chat_box = st.container(height=380)
        with _chat_box:
            if not st.session_state.mc_messages:
                with st.chat_message("assistant"):
                    st.markdown(
                        "Hi, I'm Dr. Maya. I'm glad you're here.\n\n"
                        "This is a space where you can say what's actually on your mind. "
                        "Whatever you're carrying today, I'm here to listen.\n\n"
                        "How are you doing?"
                    )
            for _msg in st.session_state.mc_messages:
                with st.chat_message(_msg["role"]):
                    _clean = re.sub(r'\[MOOD_DATA:.*?\]', '', _msg["content"]).strip()
                    st.markdown(_clean)

        # Mood indicator
        _cur_mood = st.session_state.mc_mood_level
        if _cur_mood:
            _mood_styles = {
                "GOOD":       ("#0A6B4B", "#E6F5EF", "Feeling well"),
                "NORMAL":     ("#0A6B4B", "#E6F5EF", "Feeling well"),
                "OKAY":       ("#92400E", "#FFFBEB", "Some things on your mind"),
                "CONCERN":    ("#92400E", "#FFFBEB", "Some things on your mind"),
                "DISTRESSED": ("#C2410C", "#FFF7ED", "Dr. Maya is here with you"),
                "CRISIS":     ("#B91C1C", "#FEF2F2", "Please reach out for support"),
            }
            _mc, _mbg, _mdesc = _mood_styles.get(_cur_mood, ("#8A93A8", "#F8F9FC", ""))
            _sc_txt = f"  {st.session_state.mc_mood_score}/10" if st.session_state.mc_mood_score else ""
            st.markdown(
                f'<div style="background:{_mbg};border:1px solid {_mc}22;'
                f'border-left:3px solid {_mc};border-radius:8px;padding:8px 14px;'
                f'margin:4px 14px;display:flex;align-items:center;'
                f'justify-content:space-between">'
                f'<span style="font-size:12px;font-weight:700;color:{_mc};'
                f'letter-spacing:0.06em">{_cur_mood}</span>'
                f'<span style="font-size:11px;color:var(--text-muted);'
                f'font-family:\'DM Mono\',monospace">{_sc_txt}</span>'
                f'</div>',
                unsafe_allow_html=True,
            )

        # Chat input
        _user_input = st.chat_input("Share how you are feeling with Dr. Maya...")
        if _user_input:
            st.session_state.mc_messages.append({"role": "user", "content": _user_input})
            with st.spinner("Connecting with Dr. Maya..."):
                _r, _ml, _ms, _kw, _eng = mindcheck.respond(
                    _user_input, st.session_state.mc_messages[:-1]
                )
            st.session_state.mc_messages.append({"role": "assistant", "content": _r})
            st.session_state.mc_mood_level = _ml
            st.session_state.mc_mood_score = _ms
            if st.session_state.voice_mode:
                st.session_state.voice_speak_pending = True
            st.rerun()

        # Footer row
        _fc1, _fc2 = st.columns([4, 1])
        with _fc1:
            st.markdown(
                '<div style="font-size:11px;color:var(--text-muted);'
                'text-align:center;padding:6px 0">'
                'Conversations are private and stored only on your device'
                '</div>',
                unsafe_allow_html=True,
            )
        with _fc2:
            if st.button("Clear", key="clear_mc"):
                st.session_state.mc_messages   = []
                st.session_state.mc_mood_level = None
                st.session_state.mc_mood_score = None
                st.rerun()

        st.markdown('</div>', unsafe_allow_html=True)  # chat body wrapper

    # ━━━ JOURNAL COLUMN ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    with col_journal:
        st.markdown(
            '<div style="background:var(--surface);border:1px solid var(--border);'
            'border-radius:var(--radius-lg);padding:20px;box-shadow:var(--shadow-sm)">',
            unsafe_allow_html=True,
        )
        st.markdown(
            '<div class="section-title" style="margin-bottom:4px">Wellness Journal</div>'
            '<div style="font-family:\'Playfair Display\',serif;font-size:18px;'
            'font-weight:600;color:var(--text-primary);margin-bottom:16px">'
            'Mood Over Time</div>',
            unsafe_allow_html=True,
        )

        _hist  = mem.get_mood_history(limit=20)
        _stats = mem.get_mood_stats()

        if not _hist:
            st.markdown(
                '<div style="height:180px;display:flex;align-items:center;'
                'justify-content:center;flex-direction:column;gap:8px;'
                'color:var(--text-muted)">'
                '<div style="font-size:24px;color:var(--border-2)">—</div>'
                '<div style="font-size:13px">No entries yet</div>'
                '<div style="font-size:12px;text-align:center">Start chatting to '
                'begin tracking your wellness</div></div>',
                unsafe_allow_html=True,
            )
        else:
            _df = pd.DataFrame(_hist)
            _df["timestamp"] = pd.to_datetime(_df["timestamp"])
            _df = _df.sort_values("timestamp")

            _dot_color_map = {
                "GOOD": "#22C55E", "NORMAL": "#22C55E",
                "OKAY": "#F59E0B", "CONCERN": "#F59E0B",
                "DISTRESSED": "#F97316", "CRISIS": "#EF4444",
            }
            _dc = _df["mood_level"].map(_dot_color_map).fillna("#8A93A8")

            _fig = go.Figure()
            _fig.add_trace(go.Scatter(
                x=_df["timestamp"], y=_df["mood_score"],
                mode="lines+markers",
                line=dict(color="#1B5EAB", width=2.5, shape="spline"),
                marker=dict(size=7, color=_dc, line=dict(width=2, color="white")),
                fill="tozeroy",
                fillcolor="rgba(27,94,171,0.05)",
                hovertemplate="<b>%{y}/10</b><br>%{x|%b %d, %H:%M}<extra></extra>",
            ))
            _fig.update_layout(
                yaxis=dict(
                    range=[0, 11], showgrid=False,
                    tickfont=dict(size=10, color="#8A93A8", family="DM Mono"),
                    tickvals=[2, 5, 8], ticktext=["Low", "Mid", "Good"],
                ),
                xaxis=dict(
                    showgrid=False,
                    tickfont=dict(size=9, color="#8A93A8", family="DM Mono"),
                ),
                height=185,
                margin=dict(l=4, r=4, t=6, b=4),
                paper_bgcolor="white",
                plot_bgcolor="white",
                showlegend=False,
            )
            st.plotly_chart(_fig, use_container_width=True,
                            config={"displayModeBar": False})

            # Recent sessions
            st.markdown(
                '<div class="section-title" style="margin:14px 0 8px">'
                'Recent Sessions</div>',
                unsafe_allow_html=True,
            )
            for _e in _hist[:5]:
                _lv  = _e.get("mood_level", "OKAY")
                _clr = _dot_color_map.get(_lv, "#8A93A8")
                st.markdown(
                    f'<div style="display:flex;align-items:center;'
                    f'justify-content:space-between;padding:7px 0;'
                    f'border-bottom:1px solid #F8F9FC">'
                    f'<div style="display:flex;align-items:center;gap:8px">'
                    f'<span style="width:7px;height:7px;border-radius:50%;'
                    f'background:{_clr};display:inline-block;flex-shrink:0"></span>'
                    f'<span style="font-family:\'DM Mono\',monospace;font-size:11px;'
                    f'color:var(--text-secondary)">{_e["timestamp"][:10]}</span>'
                    f'</div>'
                    f'<div style="display:flex;align-items:center;gap:8px">'
                    f'<span style="font-size:11px;font-weight:700;color:{_clr};'
                    f'letter-spacing:0.04em">{_lv}</span>'
                    f'<span style="font-family:\'DM Mono\',monospace;font-size:11px;'
                    f'color:var(--text-muted)">{_e["mood_score"]}/10</span>'
                    f'</div></div>',
                    unsafe_allow_html=True,
                )

            # Stats
            _s1, _s2 = st.columns(2)
            with _s1:
                st.metric("This Week", f"{_stats['week_count']}")
            with _s2:
                st.metric(
                    "Avg Score",
                    f"{_stats['avg_score']}" if _stats["avg_score"] else "—"
                )
            if _stats.get("trend"):
                st.markdown(
                    f'<p style="font-size:11px;color:var(--text-muted);'
                    f'margin-top:4px;">{_stats["trend"]}</p>',
                    unsafe_allow_html=True,
                )

            if st.button("Clear History", key="clear_hist", use_container_width=True):
                mem.clear_mood_history()
                st.success("History cleared.")
                st.rerun()

        st.markdown('</div>', unsafe_allow_html=True)  # journal card

    st.markdown('</div>', unsafe_allow_html=True)  # tab-content


# ══════════════════════════════════════════════════════════════════════════════
# TAB 2 — MEDSAFE
# ══════════════════════════════════════════════════════════════════════════════
with tab2:

    st.markdown('<div class="tab-content">', unsafe_allow_html=True)

    if "medsafe_result" not in st.session_state:
        st.session_state.medsafe_result = None

    # Page title
    st.markdown(
        '<div style="margin-bottom:24px">'
        '<div class="section-title" style="margin-bottom:6px">Module 02</div>'
        '<div style="font-family:\'Playfair Display\',serif;font-size:24px;'
        'font-weight:700;color:var(--navy)">MedSafe</div>'
        '<div style="font-size:14px;color:var(--text-secondary);margin-top:4px">'
        'Clinical drug interaction analysis based on FDA-validated data</div>'
        '</div>',
        unsafe_allow_html=True,
    )

    col_ms_in, col_ms_out = st.columns([1, 1], gap="large")

    # ── Input column ──
    with col_ms_in:
        st.markdown(
            '<div style="background:var(--surface);border:1px solid var(--border);'
            'border-radius:var(--radius-lg);padding:22px;box-shadow:var(--shadow-sm)">',
            unsafe_allow_html=True,
        )
        st.markdown(
            '<div class="section-title" style="margin-bottom:14px">'
            'Medication Input</div>',
            unsafe_allow_html=True,
        )

        _ms_mode = st.radio(
            "",
            ["Enter drug names", "Select from database"],
            horizontal=True, key="ms_mode", label_visibility="collapsed",
        )

        _known = get_all_known_drugs()
        if _ms_mode == "Enter drug names":
            _raw = st.text_area(
                "Medications:",
                placeholder="warfarin, aspirin, ibuprofen\n\nKorean names also work: "
                            "타이레놀, 이부프로펜",
                height=100, key="ms_text", label_visibility="collapsed",
            )
            _drug_list = [d.strip() for d in _raw.replace(",", "\n").split("\n")
                          if d.strip()]
        else:
            _drug_list = st.multiselect(
                "Select medications:",
                options=_known, key="ms_sel",
                placeholder="Search medications...",
                label_visibility="collapsed",
            )

        # Drug tags preview
        if _drug_list:
            _tags = " ".join(
                f'<span style="display:inline-block;background:var(--blue-light);'
                f'color:var(--blue);padding:3px 10px;border-radius:var(--radius-sm);'
                f'font-size:12px;font-weight:500;margin:2px;'
                f'border:1px solid var(--blue-mid)">{d}</span>'
                for d in _drug_list
            )
            st.markdown(f'<div style="margin:10px 0 4px">{_tags}</div>',
                        unsafe_allow_html=True)

        if st.button("Analyze Interactions", type="primary",
                     key="ms_check", use_container_width=True):
            if len(_drug_list) < 2:
                st.warning("Enter at least 2 medications.")
            else:
                with st.spinner("Analyzing interactions..."):
                    st.session_state.medsafe_result = medsafe.analyze(_drug_list)

        st.markdown('</div>', unsafe_allow_html=True)

        # Risk classification guide
        st.markdown(
            '<div style="background:var(--surface);border:1px solid var(--border);'
            'border-radius:var(--radius-lg);padding:18px 20px;'
            'box-shadow:var(--shadow-sm);margin-top:16px">',
            unsafe_allow_html=True,
        )
        st.markdown(
            '<div class="section-title" style="margin-bottom:12px">'
            'Risk Classification</div>',
            unsafe_allow_html=True,
        )
        for _sev, _bc, _bg, _desc in [
            ("Major",    "#B91C1C", "#FEF2F2",
             "Contraindicated — discontinue immediately"),
            ("Moderate", "#92400E", "#FFFBEB",
             "Requires monitoring and dose adjustment"),
            ("Minor",    "#065F46", "#ECFDF5",
             "Low risk — routine monitoring advised"),
        ]:
            st.markdown(
                f'<div style="display:flex;align-items:center;gap:12px;'
                f'padding:9px 12px;background:{_bg};border-radius:8px;'
                f'border-left:3px solid {_bc};margin-bottom:6px">'
                f'<span style="font-size:11px;font-weight:700;color:{_bc};'
                f'min-width:60px;letter-spacing:0.04em">{_sev}</span>'
                f'<span style="font-size:12px;color:var(--text-secondary)">'
                f'{_desc}</span></div>',
                unsafe_allow_html=True,
            )
        st.markdown('</div>', unsafe_allow_html=True)

    # ── Results column ──
    with col_ms_out:
        _res = st.session_state.medsafe_result

        if not _res:
            st.markdown(
                '<div style="background:var(--surface);border:1px dashed var(--border);'
                'border-radius:var(--radius-lg);padding:60px 32px;text-align:center;'
                'color:var(--text-muted);">'
                '<div style="font-size:28px;color:var(--border-2);margin-bottom:12px">'
                '&mdash;</div>'
                '<div style="font-size:14px;font-weight:500;'
                'color:var(--text-secondary)">Enter medications and click Analyze</div>'
                '<div style="font-size:12px;margin-top:6px">Results appear here</div>'
                '</div>',
                unsafe_allow_html=True,
            )
        else:
            _risk     = _res["overall_risk"]
            _sev_list = [i["severity"] for i in _res["interactions"]]

            # Overall banner
            _banner = {
                "MAJOR":    ("#FEF2F2", "#B91C1C", "MAJOR INTERACTION DETECTED"),
                "MODERATE": ("#FFFBEB", "#92400E", "MODERATE INTERACTION — MONITOR CLOSELY"),
                "MINOR":    ("#ECFDF5", "#065F46", "MINOR INTERACTION ONLY"),
                "SAFE":     ("#ECFDF5", "#0A6B4B", "NO INTERACTIONS FOUND"),
            }.get(_risk, ("#F8F9FC", "#8A93A8", "ANALYSIS COMPLETE"))
            _b_bg, _b_c, _b_txt = _banner

            st.markdown(
                f'<div style="background:{_b_bg};border:1px solid {_b_c}30;'
                f'border-left:4px solid {_b_c};border-radius:var(--radius-md);'
                f'padding:14px 18px;margin-bottom:16px">'
                f'<div style="font-size:11px;font-weight:700;color:{_b_c};'
                f'letter-spacing:0.08em">{_b_txt}</div>'
                f'<div style="font-size:12px;color:var(--text-secondary);margin-top:4px">'
                f'Analyzed {len(_res["known_drugs"])} recognized medications &middot; '
                f'{len(_res["interactions"])} interaction pair(s)</div>'
                f'</div>',
                unsafe_allow_html=True,
            )

            # Interaction cards
            if _res["interactions"]:
                for _ix in _res["interactions"]:
                    _sev = _ix["severity"]
                    _d1  = _ix["drug1"].replace("_", " ").title()
                    _d2  = _ix["drug2"].replace("_", " ").title()
                    _sev_styles = {
                        "major":    ("#B91C1C", "#FEF2F2",
                                     "Consult your doctor immediately"),
                        "moderate": ("#92400E", "#FFFBEB",
                                     "Inform your doctor at next visit"),
                        "minor":    ("#065F46", "#ECFDF5",
                                     "Routine monitoring advised"),
                        "safe":     ("#0A6B4B", "#F0FDF4", "No action required"),
                    }
                    _ic, _ib, _action = _sev_styles.get(
                        _sev, ("#8A93A8", "#F8F9FC", "Review with your pharmacist")
                    )
                    st.markdown(
                        f'<div style="background:{_ib};border:1px solid {_ic}22;'
                        f'border-left:4px solid {_ic};border-radius:var(--radius-md);'
                        f'padding:16px 18px;margin-bottom:10px">'
                        f'<div style="display:flex;align-items:center;'
                        f'justify-content:space-between;margin-bottom:8px">'
                        f'<div style="font-size:14px;font-weight:600;'
                        f'color:var(--navy)">{_d1} + {_d2}</div>'
                        f'<span style="font-size:10px;font-weight:700;color:{_ic};'
                        f'background:{_ic}18;padding:3px 10px;border-radius:20px;'
                        f'letter-spacing:0.06em;border:1px solid {_ic}33">'
                        f'{_sev.upper()}</span></div>'
                        f'<div style="font-size:13px;color:var(--text-secondary);'
                        f'line-height:1.6;margin-bottom:10px">'
                        f'{_ix["description"]}</div>'
                        f'<div style="font-size:11px;color:{_ic};font-weight:500;'
                        f'padding-top:8px;border-top:1px solid {_ic}20">'
                        f'Recommendation: {_action}</div>'
                        f'</div>',
                        unsafe_allow_html=True,
                    )
            else:
                st.markdown(
                    '<div style="background:#ECFDF5;border:1px solid #0A6B4B22;'
                    'border-left:4px solid #0A6B4B;border-radius:var(--radius-md);'
                    'padding:16px 18px">'
                    '<div style="font-size:13px;font-weight:600;color:#065F46">'
                    'No known interactions found</div>'
                    '<div style="font-size:12px;color:var(--text-secondary);margin-top:4px">'
                    'This database may not cover all combinations. '
                    'Always confirm with your pharmacist.</div>'
                    '</div>',
                    unsafe_allow_html=True,
                )

            if _res.get("llm_summary"):
                st.markdown(
                    '<div style="background:var(--surface-2);'
                    'border:1px solid var(--border);border-radius:var(--radius-md);'
                    'padding:16px 18px;margin-top:12px">'
                    '<div class="section-title" style="margin-bottom:8px">'
                    'AI Clinical Commentary</div>'
                    f'<div style="font-size:13px;color:var(--text-secondary);'
                    f'line-height:1.65">{_res["llm_summary"]}</div>'
                    '</div>',
                    unsafe_allow_html=True,
                )

            st.markdown(
                '<div style="font-size:11px;color:var(--text-muted);'
                'padding:12px 0;border-top:1px solid var(--border);margin-top:8px">'
                'This analysis is for informational purposes only. Always consult your '
                'pharmacist or physician before making any medication changes.'
                '</div>',
                unsafe_allow_html=True,
            )

    st.markdown('</div>', unsafe_allow_html=True)  # tab-content


# ══════════════════════════════════════════════════════════════════════════════
# TAB 3 — NOTEEASE
# ══════════════════════════════════════════════════════════════════════════════
with tab3:

    st.markdown('<div class="tab-content">', unsafe_allow_html=True)

    if "ne_result"  not in st.session_state: st.session_state.ne_result  = None
    if "note_input" not in st.session_state: st.session_state.note_input = ""

    # Page title
    st.markdown(
        '<div style="margin-bottom:24px">'
        '<div class="section-title" style="margin-bottom:6px">Module 03</div>'
        '<div style="font-family:\'Playfair Display\',serif;font-size:24px;'
        'font-weight:700;color:var(--navy)">NoteEase</div>'
        '<div style="font-size:14px;color:var(--text-secondary);margin-top:4px">'
        'Clinical note translation &mdash; structured summaries for clinicians '
        'and plain-language reports for patients</div>'
        '</div>',
        unsafe_allow_html=True,
    )

    # Input card
    st.markdown(
        '<div style="background:var(--surface);border:1px solid var(--border);'
        'border-radius:var(--radius-lg);padding:22px;box-shadow:var(--shadow-sm);'
        'margin-bottom:20px">',
        unsafe_allow_html=True,
    )
    st.markdown(
        '<div class="section-title" style="margin-bottom:12px">'
        'Clinical Note Input</div>',
        unsafe_allow_html=True,
    )

    _nb1, _nb2, _nb3 = st.columns([1, 1, 2])
    with _nb1:
        if st.button("Load Sample", key="ne_sample", use_container_width=True):
            st.session_state.note_input = noteease.SAMPLE_NOTE
            st.session_state.ne_result  = None
            st.rerun()
    with _nb2:
        if st.button("Clear", key="ne_clear_top", use_container_width=True):
            st.session_state.note_input = ""
            st.session_state.ne_result  = None
            st.rerun()
    with _nb3:
        _gen_btn = st.button(
            "Generate Summaries", type="primary",
            key="ne_gen", use_container_width=True,
        )

    _note_text = st.text_area(
        "Clinical note",
        value=st.session_state.note_input,
        height=190,
        key="note_input",
        placeholder=(
            "Paste a clinical note here, or click Load Sample for a STEMI example...\n\n"
            "e.g. Patient: 58 y/o male, chest pain 8/10, BP 158/94, "
            "ST elevation V1-V4 on ECG, Troponin I 2.8 ng/mL..."
        ),
        label_visibility="collapsed",
    )
    st.markdown('</div>', unsafe_allow_html=True)

    if _gen_btn:
        _to_use = st.session_state.get("note_input", "").strip()
        if not _to_use:
            st.warning("Paste a clinical note or click Load Sample first.")
        else:
            with st.spinner("Generating summaries..."):
                st.session_state.ne_result = noteease.summarize(_to_use)

    _nr = st.session_state.ne_result
    if _nr:
        _eng_label = {
            "ollama":     "Ollama (local)",
            "groq":       "Groq AI",
            "rule-based": "Offline extraction",
        }.get(_nr.get("engine", ""), "")
        if _eng_label:
            st.markdown(
                f'<p style="font-size:11px;color:var(--text-muted);'
                f'font-family:\'DM Mono\',monospace;margin-bottom:14px">'
                f'Generated by: {_eng_label}</p>',
                unsafe_allow_html=True,
            )

        _nc1, _nc2 = st.columns(2, gap="large")

        with _nc1:
            st.markdown(
                '<div style="background:var(--navy);padding:14px 20px;'
                'border-radius:var(--radius-lg) var(--radius-lg) 0 0">'
                '<div class="section-title" style="color:#3D5475;margin-bottom:3px">'
                'For clinicians</div>'
                '<div style="font-family:\'Playfair Display\',serif;font-size:16px;'
                'font-weight:600;color:white">Clinical Summary</div>'
                '</div>'
                '<div style="background:var(--surface);border:1px solid var(--border);'
                'border-top:none;border-radius:0 0 var(--radius-lg) var(--radius-lg);'
                'padding:20px;min-height:280px">',
                unsafe_allow_html=True,
            )
            st.markdown(_nr["doctor"])
            st.markdown('</div>', unsafe_allow_html=True)
            st.download_button(
                "Download Clinical Summary",
                data=_nr["doctor"],
                file_name=f"clinical_summary_{datetime.now().strftime('%Y%m%d_%H%M')}.txt",
                mime="text/plain",
                use_container_width=True,
            )

        with _nc2:
            st.markdown(
                '<div style="background:var(--green);padding:14px 20px;'
                'border-radius:var(--radius-lg) var(--radius-lg) 0 0">'
                '<div class="section-title" style="color:rgba(255,255,255,0.45);'
                'margin-bottom:3px">For patients</div>'
                '<div style="font-family:\'Playfair Display\',serif;font-size:16px;'
                'font-weight:600;color:white">Your Health Summary</div>'
                '</div>'
                '<div style="background:var(--surface);border:1px solid var(--border);'
                'border-top:none;border-radius:0 0 var(--radius-lg) var(--radius-lg);'
                'padding:20px;min-height:280px">',
                unsafe_allow_html=True,
            )
            st.markdown(_nr["patient"])
            st.markdown('</div>', unsafe_allow_html=True)
            st.download_button(
                "Download Patient Summary",
                data=_nr["patient"],
                file_name=f"patient_summary_{datetime.now().strftime('%Y%m%d_%H%M')}.txt",
                mime="text/plain",
                use_container_width=True,
            )

        st.markdown(
            '<div style="background:var(--surface-2);border:1px solid var(--border);'
            'border-radius:var(--radius-md);padding:12px 16px;margin-top:12px;'
            'font-size:12px;color:var(--text-muted)">'
            'These AI-generated summaries are for informational purposes only and do not '
            'constitute medical advice. Always review with your healthcare provider before '
            'making clinical or personal health decisions.'
            '</div>',
            unsafe_allow_html=True,
        )

    st.markdown('</div>', unsafe_allow_html=True)  # tab-content
