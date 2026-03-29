from fastapi import APIRouter
import json

router = APIRouter()

def load_reports():
    with open("app/data/reports.json") as f:
        return json.load(f)

def load_graph():
    with open("app/data/graph.json") as f:
        return json.load(f)


@router.get("/api/dashboard")
def get_dashboard_data():
    reports = load_reports()
    graph = load_graph()

    # 📊 Compute Stats
    total_reports = len(reports)

    no_supply = sum(1 for r in reports if r["pressure"] == "none")
    low_pressure = sum(1 for r in reports if r["pressure"] == "low")

    high_risk_zones = no_supply + low_pressure

    current_demand = "High" if high_risk_zones > 3 else "Normal"

    on_time = sum(1 for r in reports if r["pressure"] in ["medium", "high"])
    areas_on_time = int((on_time / total_reports) * 100) if total_reports > 0 else 0

    # 📈 Supply Trend
    supply_trend = {
        "labels": ["Mon", "Tue", "Wed", "Thu", "Fri"],
        "data": [12, 18, 10, 15, 14]
    }

    # 📊 Risk Distribution
    area_risk = {}
    for r in reports:
        area = r["area"]
        if area not in area_risk:
            area_risk[area] = 0
        if r["pressure"] in ["low", "none"]:
            area_risk[area] += 1

    risk_distribution = {
        "labels": list(area_risk.keys()),
        "data": list(area_risk.values())
    }

    reliability = {
        "zoneA": 85,
        "zoneB": 42
    }

    risk_alerts = sorted(area_risk.items(), key=lambda x: x[1], reverse=True)[:4]

    return {
        "stats": {
            "areasOnTime": areas_on_time,
            "highRiskZones": high_risk_zones,
            "reportsToday": total_reports,
            "currentDemand": current_demand
        },
        "supplyTrend": supply_trend,
        "riskDistribution": risk_distribution,
        "reliability": reliability,
        "riskAlerts": risk_alerts,
        "graph": graph   # ✅ ensure this is here
    }