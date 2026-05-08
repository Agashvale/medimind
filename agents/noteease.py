"""
NoteEase Agent — clinical note summarizer.
Generates doctor (technical) and patient (plain English) versions.
3-layer: Ollama → Groq → rule-based keyword extraction (always works).
"""

import re
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

try:
    from tools import ollama_client as ollama
except ImportError:
    ollama = None

DOCTOR_SYSTEM = """You are a senior physician writing a structured clinical summary.
Extract and organize the following from the clinical note provided:

**Chief Complaint:** [one concise line]
**Key Findings & Vitals:** [bullet points with measurements]
**Diagnosis:** [primary diagnosis with ICD-10 code if possible]
**Treatment Plan & Medications:** [numbered list]
**Follow-up Instructions:** [numbered list]

Use precise medical terminology and standard abbreviations (HTN, T2DM, SOB, etc.).
Be concise. If information is not in the note, write "Not documented."
Format with markdown bold headers exactly as shown above."""

PATIENT_SYSTEM = """You are a warm, caring doctor explaining a patient's medical notes in simple everyday language.
The patient has NO medical background. Use words a 12-year-old would understand.
Be reassuring, clear, and compassionate.

Structure your response EXACTLY as:

**What happened to you:**
[1-2 plain sentences explaining the visit or condition]

**What the doctors found:**
[3-5 bullet points in plain language — no medical jargon, or explain any term you use]

**How we're helping you:**
[bullet points describing the treatment plan in simple terms]

**What you need to do:**
[numbered steps — practical, clear instructions]

**When to come back or call us:**
[specific, clear guidance]

End with one warm, encouraging closing sentence.
Never use unexplained medical abbreviations."""


SPECIALTY_DOCTOR_PROMPTS: dict[str, str] = {
    "general": DOCTOR_SYSTEM,
    "cardiology": """You are a senior cardiologist writing a structured cardiac clinical summary.
Extract and organize from the clinical note:

**Chief Complaint:** [one concise line]
**Cardiac Findings & Vitals:** [ECG, troponin, echo findings, BP/HR]
**Diagnosis:** [primary cardiac diagnosis with ICD-10]
**Interventions & Medications:** [PCI/CABG, antithrombotics, rate/rhythm control, etc.]
**Discharge/Follow-up Plan:** [cardiology follow-up, medications, lifestyle modifications]

Use cardiology-specific terminology (STEMI, NSTEMI, EF, CHF, AFib, etc.). Be concise.""",
    "psychiatry": """You are a senior psychiatrist writing a structured psychiatric assessment.
Extract and organize from the clinical note:

**Presenting Problem:** [chief mental health complaint]
**Mental Status Exam:** [orientation, mood, affect, thought process, cognition, insight]
**DSM-5 Diagnosis:** [primary diagnosis with specifiers, GAF score if mentioned]
**Safety Assessment:** [suicidality/homicidality — low/moderate/high risk]
**Treatment Plan:** [medications with doses, therapy modality, disposition, follow-up]

Use DSM-5 terminology. Highlight any safety concerns prominently.""",
    "emergency": """You are a senior emergency physician writing a structured ED note summary.
Extract and organize from the clinical note:

**Chief Complaint & Triage:** [presenting complaint and triage category/ESI level]
**Primary Survey:** [ABCDE findings, GCS, vitals on arrival]
**Key Investigations:** [critical labs, imaging, ECG findings]
**Working Diagnosis:** [ED diagnosis with ICD-10]
**Management & Disposition:** [interventions performed, admission/discharge decision]

Use EM-specific terminology (ABCDE, GCS, FAST, NEXUS). Flag time-critical findings.""",
    "pediatrics": """You are a senior pediatrician writing a structured pediatric clinical summary.
Extract and organize from the clinical note:

**Chief Complaint:** [presenting symptom; include patient age and weight]
**Developmental & Growth:** [relevant milestones, weight/height percentiles if mentioned]
**Clinical Findings:** [vitals with age-appropriate norms, physical examination]
**Pediatric Diagnosis:** [ICD-10 code and full name]
**Treatment Plan:** [weight-based dosing, immunization updates, caregiver instructions]

Use pediatric-specific norms. Note vaccination status and any developmental concerns.""",
    "discharge": """You are a senior physician writing a structured hospital discharge summary.
Extract and organize from the clinical note:

**Admission Diagnosis:** [reason for admission]
**Hospital Course:** [key events, procedures, response to treatment during admission]
**Discharge Diagnosis:** [final diagnosis with ICD-10]
**Discharge Medications:** [complete reconciled medication list with doses and frequency]
**Follow-up & Instructions:** [specific appointments, warning signs, activity/diet restrictions]

Ensure medication reconciliation is complete. All follow-up instructions must be explicit.""",
}


def _call_llm(prompt: str, system: str) -> tuple[str, str]:
    """Try Ollama then Groq. Returns (response_text, engine_name)."""
    messages = [{"role": "user", "content": prompt}]

    # Layer 1: Ollama
    try:
        if ollama and ollama.is_ollama_available():
            r = ollama.chat(messages, system=system)
            if r and r.strip():
                return r.strip(), "ollama"
    except Exception:
        pass

    # Layer 2: Groq (import inline so .env key is always fresh)
    try:
        from tools.groq_client import chat as groq_chat
        r = groq_chat(messages, system=system)
        if r and r.strip():
            return r.strip(), "groq"
    except Exception:
        pass

    return "", "none"


def _rule_based_fallback(note: str) -> dict:
    """Keyword-extraction fallback when both AI layers are unavailable."""
    lower = note.lower()

    # Detect primary condition
    conditions = [
        ("stemi", "Acute Myocardial Infarction — STEMI", "I21.0"),
        ("nstemi", "Non-ST-Elevation Myocardial Infarction", "I21.4"),
        ("chest pain", "Chest Pain — Cardiac Evaluation", "R07.9"),
        ("pneumonia", "Pneumonia", "J18.9"),
        ("diabetes", "Type 2 Diabetes Mellitus — Management", "E11.9"),
        ("hypertension", "Essential Hypertension", "I10"),
        ("fracture", "Fracture", "T14.2"),
        ("copd", "COPD Exacerbation", "J44.1"),
        ("stroke", "Cerebrovascular Accident", "I64"),
        ("sepsis", "Sepsis", "A41.9"),
        ("asthma", "Asthma Exacerbation", "J45.901"),
        ("uti", "Urinary Tract Infection", "N39.0"),
        ("fever", "Fever of Unknown Origin / Infectious Process", "R50.9"),
    ]
    condition_name, icd = "Medical Condition Under Evaluation", "—"
    for keyword, name, code in conditions:
        if keyword in lower:
            condition_name, icd = name, code
            break

    # Extract vitals with regex
    vitals: list[str] = []
    for pattern, label in [
        (r'BP\s+(\d+/\d+)', "BP"),
        (r'HR\s+(\d+)', "HR"),
        (r'RR\s+(\d+)', "RR"),
        (r'SpO2\s+(\d+)', "SpO2"),
        (r'Temp\s+(\d+\.?\d*)', "Temp"),
    ]:
        m = re.search(pattern, note, re.IGNORECASE)
        if m:
            vitals.append(f"{label}: {m.group(1)}")

    vitals_str = " | ".join(vitals) if vitals else "See original note"

    # Extract medications
    med_matches = re.findall(
        r'\b(?:started on|on|taking|given|administered|prescribed|medications?:)\s+([A-Za-z]+(?:\s+\d+\s*mg)?)',
        note, re.IGNORECASE
    )
    meds = list(dict.fromkeys(m.strip() for m in med_matches if len(m.strip()) > 3))[:6]
    meds_lines = "\n".join(f"{i+1}. {m.title()}" for i, m in enumerate(meds)) if meds else "1. As prescribed by treating physician"

    doctor = f"""**Chief Complaint:** {condition_name}

**Key Findings & Vitals:**
- {vitals_str}
- Clinical presentation as documented in original note
- Relevant history and examination findings noted

**Diagnosis:** {condition_name} (ICD-10: {icd})

**Treatment Plan & Medications:**
{meds_lines}

**Follow-up Instructions:**
1. Follow-up as directed by treating physician
2. Return to ED if symptoms worsen or new symptoms develop
3. Take all medications as prescribed

*⚠️ AI summarization temporarily unavailable — structural extraction only. Please review the original note.*"""

    pt_condition = condition_name.split("—")[0].strip().lower()

    patient = f"""**What happened to you:**
You came to see the medical team because of {pt_condition}. Your doctors carefully reviewed your condition and made a plan to help you feel better and stay safe.

**What the doctors found:**
{f'- Your vital signs were checked: {vitals_str}' if vitals else '- Your vital signs and symptoms were carefully evaluated'}
- Your medical history and current medications were reviewed
- The medical team assessed your overall condition

**How we're helping you:**
{chr(10).join(f'- Your doctor prescribed {m.lower()} as part of your treatment' for m in meds[:3]) if meds else '- Your doctor has created a personalized treatment plan for you'}
- The healthcare team is monitoring your condition closely

**What you need to do:**
1. Take all medications exactly as your doctor prescribed — don't stop them without asking first
2. Rest and allow your body to recover
3. Eat well, drink plenty of water, and avoid alcohol
4. Follow any specific instructions your doctor gave you

**When to come back or call us:**
- If your symptoms get worse or you feel worse overall
- If you develop new symptoms you didn't have before
- If you have any questions about your medications or recovery

Your care team is here for you every step of the way — you are in good hands. 💙"""

    return {"doctor": doctor, "patient": patient, "engine": "rule-based"}


def get_sample(template: str = "general") -> str:
    samples = {
        "general": "Patient 45F, headache 3 days duration, BP 140/90, prescribed ibuprofen 400mg TID",
        "cardiology": """Patient 58M acute chest pain 2hr,
ST elevation leads II III aVF, troponin 2.4 ng/mL elevated,
started aspirin 325mg heparin drip, diagnosis inferior STEMI I21.1""",
        "psychiatry": """Patient 25F, low mood 3 months, anhedonia,
poor sleep, PHQ-9 score 18 (severe), no suicidal ideation,
starting sertraline 50mg, CBT referral""",
        "emergency": """Patient 32M, RTA, GCS 14, BP 90/60,
HR 120, abdominal tenderness, FAST positive, IV access x2,
1L NS bolus, surgical consult""",
        "pediatrics": "Patient 8F 28kg, fever 39.2C x2 days, sore throat, tonsillar exudate, rapid strep positive, amoxicillin 500mg BID x10 days",
        "discharge": """Admitted for NSTEMI, PCI performed LAD stent,
discharge on aspirin, clopidogrel, atorvastatin, metoprolol,
follow cardiology 2 weeks, low sodium diet, no strenuous activity 4 weeks""",
    }
    return samples.get(template, samples["general"])


def summarize(clinical_note: str, template: str = "general") -> dict:
    """
    Summarize a clinical note into doctor and patient versions.
    Returns: {"doctor": str, "patient": str, "engine": str}
    """
    if not clinical_note.strip():
        return {
            "doctor": "No clinical note provided.",
            "patient": "No clinical note provided.",
            "engine": "none",
        }

    prompt = (
        "Please summarize the following clinical note according to your instructions:\n\n"
        f"---\n{clinical_note.strip()}\n---"
    )

    doctor_system = SPECIALTY_DOCTOR_PROMPTS.get(template, DOCTOR_SYSTEM)
    doctor_text, doc_engine   = _call_llm(prompt, doctor_system)
    patient_text, pat_engine  = _call_llm(prompt, PATIENT_SYSTEM)

    # If either AI call failed, fall back to rule-based for that version
    if not doctor_text or not patient_text:
        fallback = _rule_based_fallback(clinical_note)
        doctor_text  = doctor_text  or fallback["doctor"]
        patient_text = patient_text or fallback["patient"]

    engine = doc_engine if doc_engine != "none" else "rule-based"

    return {
        "doctor": doctor_text,
        "patient": patient_text,
        "doctor_version": doctor_text,
        "patient_version": patient_text,
        "engine": engine
    }


SAMPLE_NOTE = """Patient: 58 y/o male presented to ED with acute onset chest pain (8/10),
onset 45 minutes ago while climbing stairs. Pain radiates to left arm and jaw.
Associated diaphoresis, nausea, and mild dyspnea.
PMH: HTN, T2DM, hypercholesterolemia. Ex-smoker (20 pack-years, quit 5 years ago).
Current medications: Amlodipine 10mg OD, Metformin 1000mg BD, Atorvastatin 40mg ON.
Allergies: Penicillin (rash).

Vitals on arrival: BP 158/94 mmHg, HR 98 bpm, RR 20/min, SpO2 97% RA, Temp 37.1°C.

Investigations:
ECG: ST elevation 2-3mm in leads V1-V4, reciprocal ST depression in inferior leads (II, III, aVF).
Troponin I: 2.8 ng/mL (elevated; normal <0.04 ng/mL).
CXR: Mild cardiomegaly. No acute pulmonary edema.
BMP: Glucose 11.2 mmol/L, Creatinine 98 umol/L, K+ 4.1 mEq/L.

Assessment: Anterior STEMI. Cath lab activated emergently.

Plan:
1. Aspirin 300mg PO stat (loading dose)
2. Clopidogrel 600mg PO loading dose
3. Enoxaparin 1mg/kg SC (weight-based dosing)
4. IV morphine 2mg for pain control
5. O2 supplementation to maintain SpO2 >95%
6. Stat cardiac catheterization for primary percutaneous coronary intervention (PCI)
7. Hold Metformin pre-procedure (contrast nephropathy risk)
8. Continuous cardiac monitoring, IV access x2

Patient and family counseled regarding diagnosis, procedure risks/benefits. Informed consent obtained."""
