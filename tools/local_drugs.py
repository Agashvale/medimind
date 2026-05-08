import csv
import os

CSV_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "drugs.csv")

SEVERITY_COLOR = {
    "major":    "#E74C3C",
    "moderate": "#F39C12",
    "minor":    "#F1C40F",
    "safe":     "#27AE60",
}

SEVERITY_EMOJI = {
    "major":    "🔴",
    "moderate": "🟠",
    "minor":    "🟡",
    "safe":     "🟢",
}

# Korean brand/common names → English drug names
KOREAN_ALIASES: dict[str, str] = {
    "타이레놀":   "acetaminophen",
    "이부프로펜": "ibuprofen",
    "아스피린":   "aspirin",
    "메트포르민": "metformin",
    "리피토":     "atorvastatin",
    "노바스크":   "amlodipine",
    "바이아그라": "sildenafil",
    "쿠마딘":     "warfarin",
    "나프록센":   "naproxen",
    "덱시부프로펜": "ibuprofen",
    "클로피도그렐": "clopidogrel",
    "씨알리스":   "tadalafil",
    "세트리진":   "cetirizine",
    "오메프라졸": "omeprazole",
    "암로디핀":   "amlodipine",
    "항생제":     "amoxicillin",
    "혈압약":     "lisinopril",
    "당뇨약":     "metformin",
    "와파린":     "warfarin",
    "심장약":     "digoxin",
}


def _normalize(name: str) -> str:
    cleaned = name.strip().lower().replace("-", "_").replace(" ", "_")
    # Check Korean alias first on original stripped name, then normalized
    return (
        KOREAN_ALIASES.get(name.strip())
        or KOREAN_ALIASES.get(cleaned)
        or cleaned
    )


def _load_interactions() -> list[dict]:
    interactions = []
    with open(CSV_PATH, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            interactions.append({
                "drug1":       row["drug1"].strip().lower(),
                "drug2":       row["drug2"].strip().lower(),
                "severity":    row["severity"].strip().lower(),
                "description": row["description"].strip(),
            })
    return interactions


def check_interactions(drug_names: list[str]) -> list[dict]:
    """
    Given a list of drug names (English or Korean), return all known interactions.
    Each result: drug1, drug2, severity, description, color, emoji.
    """
    normalized = [_normalize(d) for d in drug_names]
    interactions = _load_interactions()
    results = []

    for i, d1 in enumerate(normalized):
        for d2 in normalized[i + 1:]:
            for row in interactions:
                if (row["drug1"] == d1 and row["drug2"] == d2) or \
                   (row["drug1"] == d2 and row["drug2"] == d1):
                    results.append({
                        "drug1":       d1,
                        "drug2":       d2,
                        "severity":    row["severity"],
                        "description": row["description"],
                        "color":       SEVERITY_COLOR.get(row["severity"], "#888"),
                        "emoji":       SEVERITY_EMOJI.get(row["severity"], "⚪"),
                    })
                    break

    # Sort by severity: major first
    order = {"major": 0, "moderate": 1, "minor": 2, "safe": 3}
    results.sort(key=lambda r: order.get(r["severity"], 9))
    return results


def get_all_known_drugs() -> list[str]:
    interactions = _load_interactions()
    drugs: set[str] = set()
    for row in interactions:
        drugs.add(row["drug1"])
        drugs.add(row["drug2"])
    return sorted(drugs)
