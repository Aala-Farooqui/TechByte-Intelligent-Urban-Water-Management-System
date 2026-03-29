from fastapi import APIRouter
import json
from groq import Groq
import os
from dotenv import load_dotenv

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

router = APIRouter()

GRAPH_PATH = "app/data/graph.json"

def generate_ai_insight(tank_capacity, supply_time, total_before, total_after, risk_before, risk_after):
    prompt = f"""
You are an AI expert in urban water management systems.

You MUST use actual numbers from the data below. Do NOT give generic statements.

DATA:
- Tank Capacity: {tank_capacity}
- Supply Time: {supply_time}
- Total Delay Before: {total_before}
- Total Delay After: {total_after}
- Risk Before: {risk_before}
- Risk After: {risk_after}

RULES:
- Each line MUST include at least one numeric value from the data
- Be specific and analytical
- No generic phrases like "system stable" or "efficient"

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

        # 🔥 Extra safety (empty response case)
        if not content or len(content.strip()) < 10:
            raise Exception("Empty AI response")

        return content

    except Exception as e:
        print("⚠️ Groq failed:", e)

        # 🔥 FALLBACK TRIGGERED
        return fallback_ai_insight(
            tank_capacity,
            supply_time,
            total_before,
            total_after,
            risk_before,
            risk_after
        )

def fallback_ai_insight(tank_capacity, supply_time, total_before, total_after, risk_before, risk_after):
    improvement = risk_before - risk_after

    # 🔹 Insight
    if improvement > 0:
        insight = "System performance improved due to optimized parameters reducing overall delay and congestion levels"
    elif improvement < 0:
        insight = "System performance degraded due to suboptimal parameters increasing delays and network congestion levels"
    else:
        insight = "System performance remained stable with no significant changes in delay or risk observed"

    # 🔹 Reason
    if tank_capacity > 100 and supply_time < 7:
        reason = "Higher storage capacity and early supply distribution reduced peak load pressure significantly"
    elif supply_time > 8:
        reason = "Late supply timing caused accumulation of demand leading to increased congestion across network"
    else:
        reason = "Moderate parameter adjustments resulted in limited impact on overall system performance and flow"

    # 🔹 Recommendation
    if risk_after > 70:
        recommendation = "Increase tank capacity and shift supply timing earlier to reduce risk and congestion"
    elif risk_after > 40:
        recommendation = "Slightly optimize supply timing and monitor system to further reduce delays gradually"
    else:
        recommendation = "Maintain current configuration and monitor demand patterns for future scalability improvements"

    return f"""
Insight: {insight}
Reason: {reason}
Recommendation: {recommendation}
"""


# 🔹 Load graph
def load_graph():
    with open(GRAPH_PATH) as f:
        return json.load(f)


# 🔥 Simulation API
@router.post("/api/simulate")
def simulate_changes(input_data: dict):

    graph = load_graph()

    tank_capacity = int(input_data.get("tankCapacity", 100))
    supply_time = int(input_data.get("supplyTime", 7))

    updated_edges = []
    original_edges = []

    total_before = 0
    total_after = 0

    delay_factor = 0

    if tank_capacity > 100:
        delay_factor -= 1
    if supply_time < 7:
        delay_factor -= 1
    if supply_time > 8:
        delay_factor += 1

    for edge in graph["edges"]:
        before = edge["delay"]
        after = max(0, before + delay_factor)

        total_before += before
        total_after += after

        original_edges.append({
            "from": edge["from"],
            "to": edge["to"],
            "delay": before
        })

        updated_edges.append({
            "from": edge["from"],
            "to": edge["to"],
            "delay": after
        })

    risk_before = min(100, int(total_before * 2))
    risk_after = min(100, int(total_after * 2))
    improvement = risk_before - risk_after

    if risk_after < 40:
        impact = "System running efficiently"
    elif risk_after < 70:
        impact = "Moderate delays expected"
    else:
        impact = "High risk of disruption"

    # 🔥 NEW: AI Insight (Groq)
    ai_insight = generate_ai_insight(
        tank_capacity,
        supply_time,
        total_before,
        total_after,
        risk_before,
        risk_after
    )

    return {
        "beforeGraph": original_edges,
        "afterGraph": updated_edges,
        "totalBefore": total_before,
        "totalAfter": total_after,
        "riskBefore": risk_before,
        "riskAfter": risk_after,
        "improvement": improvement,
        "impact": impact,
        "aiInsight": ai_insight   # 🔥 real AI output
    }