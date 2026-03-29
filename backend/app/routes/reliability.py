from fastapi import APIRouter
import json
from collections import defaultdict
from groq import Groq
import os
from dotenv import load_dotenv

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

router = APIRouter()

REPORTS_PATH = "app/data/reports.json"


# 🔹 Load reports
def load_reports():
    with open(REPORTS_PATH) as f:
        return json.load(f)


# 🔥 AI Insight (SAME STYLE AS SIMULATION)
def generate_ai_insight(area, reliability, fairness, issues, trust):
    prompt = f"""
You are an AI expert in urban water distribution systems.

You MUST use actual numbers from the data below. Do NOT give generic statements.

DATA:
- Area: {area}
- Reliability: {reliability}%
- Fairness: {fairness}%
- Issues: {issues}
- Trust: {trust}%

RULES:
- Each line MUST include at least one numeric value
- Max 14 words per line
- Be analytical and specific
- No generic phrases

OUTPUT FORMAT:
Insight: (max 14 words, must include numbers)
Reason: (max 14 words, must include numbers)
Recommendation: (max 14 words, must include numbers)
"""

    try:
        response = client.chat.completions.create(
            model="openai/gpt-oss-20b",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.5
        )

        content = response.choices[0].message.content

        if not content or len(content.strip()) < 10:
            raise Exception("Empty AI response")

        return content

    except Exception as e:
        print("⚠️ Groq failed:", e)

        return fallback_ai_insight(
            area,
            reliability,
            fairness,
            issues,
            trust
        )


# 🔁 FALLBACK (LIKE SIMULATION)
def fallback_ai_insight(area, reliability, fairness, issues, trust):

    if reliability > 75:
        insight = f"{area} reliability {reliability}% shows strong supply consistency"
    elif reliability > 50:
        insight = f"{area} reliability {reliability}% indicates moderate instability"
    else:
        insight = f"{area} reliability {reliability}% indicates critical supply failure"

    if issues > 5:
        reason = f"{issues} issues detected reducing fairness {fairness}% significantly"
    else:
        reason = f"{issues} issues keeping fairness stable at {fairness}%"

    if reliability < 60:
        recommendation = f"Increase supply to improve reliability from {reliability}% above 75%"
    else:
        recommendation = f"Maintain system to sustain reliability at {reliability}%"

    return f"""
Insight: {insight}
Reason: {reason}
Recommendation: {recommendation}
"""


# 🔥 MAIN API (AREA-BASED ONLY)
@router.get("/api/reliability/{area}")
def get_reliability(area: str):

    reports = load_reports()

    # Filter only selected area
    entries = [r for r in reports if r["area"] == area]

    if not entries:
        return {"error": "Area not found"}

    total = len(entries)

    normal = sum(1 for e in entries if e["pressure"] == "normal")
    low = sum(1 for e in entries if e["pressure"] == "low")
    none = sum(1 for e in entries if e["pressure"] == "none")

    reliability = int(((normal + 0.3 * low) / total) * 100)
    fairness = int(((normal + 0.5 * low) / total) * 100)
    issues = low + none
    trust = int(sum(e.get("trust", 70) for e in entries) / total)

    # 🔥 AI Insight (REAL, STRUCTURED)
    ai_insight = generate_ai_insight(
        area,
        reliability,
        fairness,
        issues,
        trust
    )

    return {
        "area": area,
        "reliability": reliability,
        "fairness": fairness,
        "issues": issues,
        "trust": trust,
        "aiInsight": ai_insight
    }


# 🔹 Dropdown API
@router.get("/api/areas")
def get_areas():
    reports = load_reports()
    return sorted(list(set(r["area"] for r in reports)))