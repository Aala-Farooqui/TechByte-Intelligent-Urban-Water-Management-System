# graph_insights.py
from fastapi import APIRouter
import json
import requests
import os
from dotenv import load_dotenv
from pathlib import Path

router = APIRouter()

# ✅ Load .env (same as reports.py)
env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

GRAPH_PATH = "app/data/graph.json"


# ------------------------------
# Helpers
# ------------------------------
def load_graph():
    try:
        with open(GRAPH_PATH) as f:
            return json.load(f)
    except:
        return {}


# ------------------------------
# 🤖 GRAPH AI INSIGHTS
# ------------------------------
@router.get("/api/graph/insights")
def get_graph_insights(run: bool = False):
    if not run:
        return {"insight": "Click 'Generate Insight' to analyze supply network."}

    graph = load_graph()

    nodes = graph.get("nodes", [])
    edges = graph.get("edges", [])

    # 1️⃣ Extract useful data
    node_status = {n.get("id"): n.get("status") for n in nodes}
    failing = [n for n, s in node_status.items() if s in ["low", "delayed"]]
    stable = [n for n, s in node_status.items() if s == "normal"]

    bottlenecks = [
        f"{e.get('from')}→{e.get('to')} delay {e.get('delay', 0)}"
        for e in edges if e.get("delay", 0) >= 5
    ]

    graph_data = "\n".join([
        f"{n}: {s}" for n, s in node_status.items()
    ])

    # 🔑 API Key
    api_key = os.getenv("OPENROUTER_API_KEY")
    url = "https://openrouter.ai/api/v1/chat/completions"

    # 2️⃣ Try OpenRouter AI
    try:
        headers = {
            "Authorization": f"Bearer {api_key}",
            "HTTP-Referer": "http://localhost:3000",
            "Content-Type": "application/json"
        }

        payload = {
            "model": "google/gemma-3-27b-it:free",
            "messages": [
                {
                    "role": "user",
                    "content": (
                        f"GRAPH DATA:\n{graph_data}\n\n"
                        f"Bottlenecks: {bottlenecks}\n\n"
                        "TASK: 4-line analysis.\n"
                        "Line 1: Problem nodes(10 words).\n"
                        "Line 2: Stable nodes (10 words).\n"
                        "Line 3: Root cause (10 words).\n"
                        "Line 4: Engineering fix (10 words).\n"
                        "No bold. No bullets."
                    )
                }
            ],
            "temperature": 0.4,
            "max_tokens": 500
        }

        response = requests.post(url, headers=headers, json=payload, timeout=15)

        if response.status_code == 200:
            result = response.json()
            ai_text = result['choices'][0]['message']['content']
            return {"insight": ai_text.strip()}

        print(f"OpenRouter Error: {response.status_code} - {response.text}")
        raise Exception("API Error")

    except Exception as e:
        # 🛡️ FALLBACK (VERY IMPORTANT for hackathon)
        line1 = f"Issues: {', '.join(failing)} experiencing delays/low supply." if failing else "All nodes operating normally."
        line2 = f"Stable: {', '.join(stable) if stable else 'None'} functioning correctly."
        line3 = f"Cause: High delay in pipeline segments ({', '.join(bottlenecks)}) causing flow disruption." if bottlenecks else "Cause: Minor fluctuations in demand."
        line4 = "Fix: Optimize flow distribution, reduce delays, and prioritize critical nodes."

        return {"insight": f"{line1}\n{line2}\n{line3}\n{line4}"}