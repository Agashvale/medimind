"""
MedSafe Agent — medication interaction checker.
Uses local drugs.csv + optional LLM explanation.
"""

import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from tools.local_drugs import check_interactions, get_all_known_drugs, SEVERITY_COLOR, SEVERITY_EMOJI

try:
    from tools import ollama_client as ollama
    from tools import groq_client as groq
except ImportError:
    ollama = None
    groq = None

SYSTEM_PROMPT = """You are MedSafe, a clinical pharmacology assistant.
Given a list of medications, provide a brief, accurate summary of their interactions.
Be professional but accessible. Focus on clinical significance.
Always recommend consulting a pharmacist or physician.
Keep your response under 150 words.
DISCLAIMER: This is not medical advice."""


def _call_llm(prompt: str) -> str:
    try:
        if ollama and ollama.is_ollama_available():
            return ollama.generate(prompt)
    except Exception:
        pass
    try:
        if groq:
            return groq.generate(prompt)
    except Exception:
        pass
    return ""


def analyze(drug_names: list[str]) -> dict:
    """
    Analyze interactions for a list of drugs.
    Returns: {
        interactions: list[dict],  # from local_drugs
        overall_risk: str,         # SAFE / MINOR / MODERATE / MAJOR
        llm_summary: str,
        known_drugs: list[str],
    }
    """
    cleaned = [d.strip() for d in drug_names if d.strip()]
    if len(cleaned) < 2:
        return {
            "interactions": [],
            "overall_risk": "SAFE",
            "llm_summary": "Please enter at least two medications to check for interactions.",
            "known_drugs": cleaned,
        }

    interactions = check_interactions(cleaned)

    if not interactions:
        overall_risk = "SAFE"
    else:
        severity_rank = {"major": 3, "moderate": 2, "minor": 1}
        max_rank = max(severity_rank.get(i["severity"], 0) for i in interactions)
        overall_risk = {3: "MAJOR", 2: "MODERATE", 1: "MINOR"}.get(max_rank, "SAFE")

    drug_list_str = ", ".join(cleaned)
    if interactions:
        interaction_lines = "\n".join(
            f"- {i['drug1']} + {i['drug2']} ({i['severity']}): {i['description']}"
            for i in interactions
        )
        prompt = (
            f"A patient is taking: {drug_list_str}.\n\n"
            f"Known interactions:\n{interaction_lines}\n\n"
            f"Provide a concise clinical summary of the most important safety considerations. "
            f"End with a reminder to consult their healthcare provider."
        )
    else:
        prompt = (
            f"A patient is taking: {drug_list_str}.\n"
            f"No known interactions were found in the local database. "
            f"Briefly reassure the patient and remind them this database may not be exhaustive, "
            f"and they should always consult their pharmacist or physician."
        )

    llm_summary = _call_llm(prompt)

    return {
        "interactions": interactions,
        "overall_risk": overall_risk,
        "llm_summary": llm_summary,
        "known_drugs": cleaned,
    }


def get_risk_color(overall_risk: str) -> str:
    mapping = {
        "SAFE": SEVERITY_COLOR["safe"],
        "MINOR": SEVERITY_COLOR["minor"],
        "MODERATE": SEVERITY_COLOR["moderate"],
        "MAJOR": SEVERITY_COLOR["major"],
    }
    return mapping.get(overall_risk, "#888888")


def get_risk_emoji(overall_risk: str) -> str:
    mapping = {
        "SAFE": SEVERITY_EMOJI["safe"],
        "MINOR": SEVERITY_EMOJI["minor"],
        "MODERATE": SEVERITY_EMOJI["moderate"],
        "MAJOR": SEVERITY_EMOJI["major"],
    }
    return mapping.get(overall_risk, "⚪")
