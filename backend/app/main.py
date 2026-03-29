from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import requests
import os
import random
from dotenv import load_dotenv
from pathlib import Path
from app.routes.reports import load_reports
from app.routes import graph_insights

# ✅ Load .env
env_path = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=env_path)

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")

# ✅ Create app
app = FastAPI()

# ✅ Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # dev only
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ✅ Import routes
from app.routes import dashboard, reports as reports_router, graph, predictions, simulation, reliability, admin, graph_insights

import utils.transport
import utils.session
app.include_router(dashboard.router)
app.include_router(reports_router.router)
app.include_router(graph.router)
app.include_router(predictions.router)
app.include_router(simulation.router)
app.include_router(reliability.router)
app.include_router(admin.router)
app.include_router(graph_insights.router)
# ------------------------------
# 🧠 NLP QUERY
# ------------------------------
class QueryRequest(BaseModel):
    query: str
    graphData: dict


@app.get("/")
def home():
    return {"message": "Backend running successfully 🚀"}


@app.post("/query")
def query_ai(req: QueryRequest):

    if not OPENROUTER_API_KEY:
        return {"answer": "❌ API Key not loaded"}

    try:
        # ✅ LOAD REAL DATA
        reports = load_reports()

        if not reports:
            return {"answer": "No water data available yet."}

        # ✅ Convert reports → readable format
        report_text = "\n".join([
            f"{r['area']} - {r['pressure']} pressure at {r['time']}"
            for r in reports
        ])

        # OPTIONAL: graph data
        nodes = req.graphData.get("nodes", [])
        node_info = "\n".join([
            f"{n.get('data', {}).get('label')} ({n.get('data', {}).get('status')})"
            for n in nodes
        ])

        PROJECT_CONTEXT = f"""
Water Reports:
{report_text}

Pipeline Nodes:
{node_info}
"""

        response = requests.post(
            "https://openrouter.ai/api/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                "Content-Type": "application/json"
            },
            json={
                "model": "openai/gpt-3.5-turbo",
                "messages": [
                    {
                        "role": "system",
                        "content": f"""
You are a Smart Water Management AI.

Use ONLY given data.

{PROJECT_CONTEXT}

Rules:
- NO definitions
- ONLY real insights
- Mention AREA names
- Identify problems + cause + action
"""
                    },
                    {
                        "role": "user",
                        "content": req.query
                    }
                ],
                "max_tokens": 200
            }
        )

        data = response.json()
        print("NLP RAW:", data)

        if "error" in data:
            return {"answer": f"❌ API Error: {data['error']['message']}"}

        return {"answer": data["choices"][0]["message"]["content"]}

    except Exception as e:
        return {"answer": f"❌ Server Error: {str(e)}"}