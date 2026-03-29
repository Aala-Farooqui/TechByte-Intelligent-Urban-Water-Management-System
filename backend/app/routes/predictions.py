from fastapi import APIRouter
import json
from collections import defaultdict
import numpy as np
import requests
import os
from dotenv import load_dotenv
from sklearn.ensemble import IsolationForest
import asyncio
from groq import Groq

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
client = Groq(api_key=GROQ_API_KEY)

load_dotenv()
router = APIRouter()

# ------------------------------
# FILE PATHS & ENV
# ------------------------------
REPORTS_PATH = "app/data/reports.json"
GRAPH_PATH = "app/data/graph.json"
ALERTS_PATH = "app/data/alerts.json"
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")

# ------------------------------
# LOAD JSON
# ------------------------------
def load_json(path, default):
    try:
        with open(path) as f:
            return json.load(f)
    except:
        return default

def load_reports():
    return load_json(REPORTS_PATH, [])

def load_graph():
    return load_json(GRAPH_PATH, {"edges": []})

def load_alerts():
    return load_json(ALERTS_PATH, [])

# ------------------------------
# FEATURE ENGINEERING
# ------------------------------
def extract_features(entries, graph):
    features = []
    targets = []
    pressure_map = {"normal": 0, "low": 1, "none": 2, "medium": 1, "high": 0}

    for i, entry in enumerate(entries):
        p_val = pressure_map.get(entry["pressure"], 0)
        connected_delay = sum(
            edge.get("delay", 0)
            for edge in graph["edges"]
            if edge["from"] == entry["area"] or edge["to"] == entry["area"]
        )
        features.append([i, p_val, connected_delay])

        # Risk calculation
        risk = 0
        if entry["pressure"] == "none":
            risk += 70
        elif entry["pressure"] in ["low", "medium"]:
            risk += 40
        else:
            risk += 10
        risk += connected_delay * 3
        if i > 0:
            prev = entries[i - 1]["pressure"]
            risk += abs(p_val - pressure_map[prev]) * 10
        targets.append(min(100, risk))

    return np.array(features), np.array(targets)

# ------------------------------
# LINEAR REGRESSION
# ------------------------------
def train_linear_regression(X, y):
    X_b = np.c_[np.ones((len(X), 1)), X]
    theta = np.linalg.pinv(X_b.T @ X_b) @ X_b.T @ y
    return theta

def predict(theta, x):
    x = np.array([1] + x)
    return x @ theta

def forecast_trend(theta, last_index):
    future = []
    for i in range(1, 6):
        pred = predict(theta, [last_index + i, 1, 5])
        future.append(int(max(0, min(100, pred))))
    return future

# ------------------------------
# MAIN API - PREDICTIONS (FAST)
# ------------------------------
@router.get("/api/predictions")
def get_predictions():
    reports = load_reports()
    graph = load_graph()
    alerts = load_alerts()
    area_data = defaultdict(list)

    for r in reports:
        area_data[r["area"]].append(r)

    predictions = []
    forecast_data = {}
    anomalies = []
    recommendations = []

    for area, entries in area_data.items():
        if len(entries) < 2:
            last_pressure = entries[-1]["pressure"]
            pressure_map = {"normal": 30, "low": 60, "none": 90}
            delay_risk = pressure_map.get(last_pressure, 30)
            predictions.append({
                "area": area,
                "delayRisk": delay_risk,
                "pressure": last_pressure.capitalize(),
                "confidence": 50
            })
            forecast_data[area] = [delay_risk] * 5
            if delay_risk > 70:
                anomalies.append(f"{area}: critical low supply")
            continue

        # FEATURES & REGRESSION
        X, y = extract_features(entries, graph)
        theta = train_linear_regression(X, y)
        last_index = len(entries)
        latest_pred = int(max(0, min(100, predict(theta, [last_index, 1, 5]))))

        last_pressure = entries[-1]["pressure"]
        pressure_label = {"none": "Low", "low": "Medium", "normal": "Normal"}.get(last_pressure, "Normal")
        confidence = min(95, 60 + len(entries) * 5)

        predictions.append({
            "area": area,
            "delayRisk": latest_pred,
            "pressure": pressure_label,
            "confidence": confidence
        })

        forecast_data[area] = forecast_trend(theta, last_index)

        # ISOLATION FOREST ANOMALY DETECTION
        iso = IsolationForest(contamination=0.1, random_state=42)
        iso.fit(X)
        anomalies_idx = np.where(iso.predict(X) == -1)[0]
        area_anomalies = [f"{area} (entry {idx}): anomaly detected" for idx in anomalies_idx]
        anomalies.extend(area_anomalies)

    # PROCESS ALERTS
    for alert in alerts:
        anomalies.append(f"ALERT: {alert['message']}")

    # GRAPH BASED STATIC RECOMMENDATIONS
    # for edge in graph["edges"]:
    #     if edge.get("delay", 0) >= 5:
    #         recommendations.append(f"Reduce delay between {edge['from']} and {edge['to']}")

    stats = {
        "highRiskZones": sum(1 for p in predictions if p["delayRisk"] > 70),
        "avgRisk": int(sum(p["delayRisk"] for p in predictions) / len(predictions)) if predictions else 0,
        "totalAreas": len(predictions)
    }

    return {
        "predictions": predictions,
        "forecast": forecast_data,
        "anomalies": anomalies,
        "recommendations": recommendations,
        "stats": stats
    }

# ------------------------------
# API: AI RECOMMENDATIONS PER AREA
# ------------------------------
@router.get("/api/recommendations/{area}")
async def get_area_recommendations(area: str):
    reports = load_reports()
    graph = load_graph()
    area_entries = [r for r in reports if r["area"] == area]

    if not area_entries:
        return {"recommendation": f"No data for area {area}"}

    # ------------------------------
    # CORE DATA (KEEP IT SMALL)
    # ------------------------------
    latest = area_entries[-1]
    last_pressure = latest["pressure"]

    # Only last 3 entries (token optimization)
    recent = area_entries[-3:]

    # Graph delay for this area
    connected_delay = sum(
        edge.get("delay", 0)
        for edge in graph["edges"]
        if edge["from"] == area or edge["to"] == area
    )

    # ------------------------------
    # ANOMALY DETECTION
    # ------------------------------
    X, _ = extract_features(area_entries, graph)
    iso = IsolationForest(contamination=0.1, random_state=42)
    iso.fit(X)
    anomalies_idx = np.where(iso.predict(X) == -1)[0]
    anomaly_flag = len(anomalies_idx) > 0

    # ------------------------------
    # BUILD STRONG CONTEXT (SHORT + SPECIFIC)
    # ------------------------------
    prompt = f"""
Area: {area}
Current pressure: {last_pressure}
Recent entries: {recent}
Pipeline delay: {connected_delay}
Anomaly: {anomaly_flag}

Give EXACTLY:
Immediate actions (10 words)
Long-term improvements (10 words)
Risk explanation (10 words)

Use area data. No generic advice.
"""

    # ------------------------------
    # AI CALL
    # ------------------------------
    try:
        response = client.chat.completions.create(
            model="openai/gpt-oss-20b",
            # max_tokens=120,   # small but enough
            # temperature=0.2,
            messages=[
                {"role": "system", "content": "Water infrastructure expert. Be specific."},
                {"role": "user", "content": prompt}
            ]
        )

        return {
            "recommendation": response.choices[0].message.content
        }

    # ------------------------------
    # 🔥 FALLBACK (AI MOCK LOGIC)
    # ------------------------------
    except Exception as e:

        # Rule-based intelligent fallback
        actions = []
        long_term = []
        risk = []

        if last_pressure == "none":
            actions.append("Restore supply immediately, inspect main valve, deploy emergency tankers")
            risk.append("No pressure indicates severe disruption and possible pipeline failure")

        elif last_pressure == "low":
            actions.append("Increase pump output, check leakage, balance distribution valves")
            risk.append("Low pressure may cause uneven supply and user dissatisfaction")

        else:
            actions.append("Maintain flow levels, monitor system, check minor inefficiencies")
            risk.append("Normal pressure but risk from hidden anomalies or rising demand")

        if connected_delay > 5:
            long_term.append("Upgrade pipelines, reduce bottlenecks, optimize routing, increase capacity")
        else:
            long_term.append("Implement smart monitoring, automate alerts, improve maintenance scheduling")

        if anomaly_flag:
            risk.append("Detected anomalies suggest unstable system behavior and potential failures")

        return {
            "recommendation": f"""
Immediate actions: {actions[0][:80]}
Long-term improvements: {long_term[0][:80]}
Risk explanation: {' '.join(risk)[:120]}
"""
        }