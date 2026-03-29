from fastapi import APIRouter
import json

router = APIRouter()

DATA_PATH = "app/data/graph.json"


# 🔹 Load graph data
def load_graph():
    with open(DATA_PATH) as f:
        return json.load(f)


# ✅ 1. Get full graph (for MapGraph.jsx)
@router.get("/api/graph")
def get_graph():
    graph = load_graph()
    edges = graph["edges"]

    # Build adjacency + delay map
    adj = {}
    delay_map = {}

    for edge in edges:
        u = edge["from"]
        v = edge["to"]
        d = edge["delay"]

        if u not in adj:
            adj[u] = []

        adj[u].append(v)
        delay_map[(u, v)] = d

    # DFS for critical path
    def dfs(node, path, total_delay):
        if node not in adj:
            return (path, total_delay)

        max_path = []
        max_delay = 0

        for neighbor in adj[node]:
            new_path, new_delay = dfs(
                neighbor,
                path + [neighbor],
                total_delay + delay_map[(node, neighbor)]
            )

            if new_delay > max_delay:
                max_delay = new_delay
                max_path = new_path

        return (max_path, max_delay)

    start = "Reservoir"
    critical_path, total_delay = dfs(start, [start], 0)

    # 🔥 Node status logic
    nodes = set()
    for edge in edges:
        nodes.add(edge["from"])
        nodes.add(edge["to"])

    node_status = {}

    for node in nodes:
        node_status[node] = "normal"

    for edge in edges:
        if edge["delay"] >= 5:
            node_status[edge["to"]] = "delayed"
        elif edge["delay"] >= 3:
            node_status[edge["to"]] = "low"

    # 🔥 Bottlenecks
    bottlenecks = [
        edge for edge in edges if edge["delay"] >= 5
    ]

    return {
        "nodes": [
            {"id": n, "status": node_status[n]}
            for n in nodes
        ],
        "edges": edges,
        "criticalPath": critical_path,
        "totalDelay": total_delay,
        "bottlenecks": bottlenecks
    }

# ✅ 2. Compute Critical Path (simple DAG logic 🔥)
@router.get("/api/graph/critical-path")
def get_critical_path():
    graph = load_graph()
    edges = graph["edges"]

    # Build adjacency + delay map
    adj = {}
    delay_map = {}

    for edge in edges:
        u = edge["from"]
        v = edge["to"]
        d = edge["delay"]

        if u not in adj:
            adj[u] = []

        adj[u].append(v)
        delay_map[(u, v)] = d

    # DFS to find max delay path
    def dfs(node, path, total_delay):
        if node not in adj:
            return (path, total_delay)

        max_path = []
        max_delay = 0

        for neighbor in adj[node]:
            new_path, new_delay = dfs(
                neighbor,
                path + [neighbor],
                total_delay + delay_map[(node, neighbor)]
            )

            if new_delay > max_delay:
                max_delay = new_delay
                max_path = new_path

        return (max_path, max_delay)

    start = "Reservoir"
    path, total_delay = dfs(start, [start], 0)

    return {
        "criticalPath": path,
        "totalDelay": total_delay
    }


# ✅ 3. Bottleneck Detection 🔥
@router.get("/api/graph/bottlenecks")
def get_bottlenecks():
    graph = load_graph()
    edges = graph["edges"]

    # Define threshold for delay
    threshold = 5

    bottlenecks = []

    for edge in edges:
        if edge["delay"] >= threshold:
            bottlenecks.append({
                "from": edge["from"],
                "to": edge["to"],
                "delay": edge["delay"]
            })

    return {
        "bottlenecks": bottlenecks
    }