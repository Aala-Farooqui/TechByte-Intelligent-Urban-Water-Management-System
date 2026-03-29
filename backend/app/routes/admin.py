from fastapi import APIRouter
import json
from collections import defaultdict
from datetime import datetime
import os
from groq import Groq

router = APIRouter()

REPORTS_PATH = "app/data/reports.json"
GRAPH_PATH = "app/data/graph.json"
ALERTS_PATH = "app/data/alerts.json"

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

# ---------------- HELPERS ---------------- #

def load_json(path, default):
    try:
        with open(path) as f:
            return json.load(f)
    except:
        return default

def save_json(path, data):
    with open(path, "w") as f:
        json.dump(data, f, indent=2)

# ---------------- AREAS ---------------- #

@router.get("/api/admin/areas")
def get_areas():
    reports = load_json(REPORTS_PATH, [])

    areas = sorted(list({
        r.get("area") for r in reports if r.get("area")
    }))

    return {"areas": areas}

# ---------------- CONTROL ---------------- #

@router.post("/api/admin/control")
def apply_control(data: dict):
    graph = load_json(GRAPH_PATH, {"nodes": [], "edges": []})

    area = data.get("area")
    supply = int(data.get("supply", 100))

    if not area:
        return {"error": "Area required"}

    for edge in graph["edges"]:
        if edge["from"] == area:
            if supply > 100:
                edge["delay"] = max(0, edge["delay"] - 1)
            elif supply < 100:
                edge["delay"] += 1

    save_json(GRAPH_PATH, graph)

    return {"message": f"Control applied to {area}"}

# ---------------- ALERTS ---------------- #

@router.post("/api/admin/alert")
def send_alert(data: dict):
    alerts = load_json(ALERTS_PATH, [])

    area = data.get("area")
    message = data.get("message")

    if not area or not message:
        return {"error": "Area and message required"}

    new_alert = {
        "message": message,
        "area": area,
        "time": datetime.now().isoformat()
    }

    alerts.insert(0, new_alert)
    save_json(ALERTS_PATH, alerts)

    return {"message": "Alert sent"}

@router.get("/api/admin/alerts")
def get_alerts():
    alerts = load_json(ALERTS_PATH, [])
    return alerts

# ---------------- RISK ---------------- #

@router.get("/api/admin/risk")
def get_risk():
    reports = load_json(REPORTS_PATH, [])

    risk_map = defaultdict(int)

    for r in reports:
        if r["pressure"] == "none":
            risk_map["high"] += 1
        elif r["pressure"] == "low":
            risk_map["moderate"] += 1
        else:
            risk_map["stable"] += 1

    return {
        "high": risk_map["high"],
        "moderate": risk_map["moderate"],
        "stable": risk_map["stable"]
    }

# ---------------- AI INSIGHT ---------------- #

@router.post("/api/admin/ai-insight")
def ai_insight():
    reports = load_json(REPORTS_PATH, [])
    graph = load_json(GRAPH_PATH, {"nodes": [], "edges": []})

    prompt = f"""
    Reports: {reports[-5:]}
    Delays: {[e.get('delay', 0) for e in graph['edges']]}

    Give:
    Insight
    Reason
    Action
    """

    response = client.chat.completions.create(
        model="openai/gpt-oss-20b",
        messages=[{"role": "user", "content": prompt}]
    )

    return {"result": response.choices[0].message.content}