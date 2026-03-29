import React, { useEffect, useState, useMemo } from "react";
import ReactFlow, { Background, Controls, MarkerType } from "reactflow";
import "reactflow/dist/style.css";

const getNodeColor = (status) => {
  if (status === "delayed") return "#ef4444"; // red
  if (status === "low") return "#facc15"; // yellow
  return "#3b82f6"; // blue
};

const getEdgeColor = (delay) => (delay >= 5 ? "#ef4444" : "#9ca3af");

const Dashboard = () => {
  const [data, setData] = useState(null);

  useEffect(() => {
    console.log("Dashboard mounted");
  }, []);

  useEffect(() => {
    fetch("http://127.0.0.1:8000/api/dashboard")
      .then((res) => res.json())
      .then((data) => setData(data))
      .catch((err) => console.error(err));
  }, []);

  // 🔥 Prepare nodes & edges for React Flow
  const nodes = useMemo(() => {
    if (!data?.graph?.nodes) return [];

    return data.graph.nodes.map((node, index) => ({
      id: node.id,
      data: { label: node.id },
      position: {
        x: (index % 3) * 220,
        y: Math.floor(index / 3) * 140,
      },
      style: {
        background: getNodeColor(node.status),
        color: "white",
        padding: "10px 15px",
        borderRadius: "10px",
        fontWeight: 500,
      },
    }));
  }, [data]);

  const edges = useMemo(() => {
    if (!data?.graph?.edges) return [];

    return data.graph.edges.map((edge) => ({
      id: `${edge.from}-${edge.to}`,
      source: edge.from,
      target: edge.to,
      label: `Delay: ${edge.delay}`,
      style: {
        stroke: getEdgeColor(edge.delay),
        strokeWidth: edge.delay >= 5 ? 3 : 1.5,
      },
      animated: edge.delay >= 5,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: getEdgeColor(edge.delay),
      },
    }));
  }, [data]);

  if (!data) {
    return <div className="p-6 text-gray-500">Loading dashboard...</div>;
  }

  return (
    <div className="flex-1 bg-gray-100 min-h-screen p-6">

      <h1 className="text-2xl font-bold mb-6">
        Intelligent Urban Water Management System
      </h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-5 mb-6">
        <div className="bg-green-500 text-white p-4 rounded-lg shadow">
          <p className="text-sm">Areas on Time</p>
          <h2 className="text-2xl font-bold">{data.stats.areasOnTime}%</h2>
        </div>
        <div className="bg-red-500 text-white p-4 rounded-lg shadow">
          <p className="text-sm">High Risk Zones</p>
          <h2 className="text-2xl font-bold">{data.stats.highRiskZones}</h2>
        </div>
        <div className="bg-blue-500 text-white p-4 rounded-lg shadow">
          <p className="text-sm">Reports Today</p>
          <h2 className="text-2xl font-bold">{data.stats.reportsToday}</h2>
        </div>
        <div className="bg-yellow-400 text-white p-4 rounded-lg shadow">
          <p className="text-sm">Current Demand</p>
          <h2 className="text-2xl font-bold">{data.stats.currentDemand}</h2>
        </div>
      </div>

      {/* Main Section */}
      <div className="grid grid-cols-3 gap-6">

        {/* LEFT: Graph */}
        <div className="col-span-2 bg-white p-5 rounded-lg shadow h-[520px] overflow-auto">
          <h2 className="text-lg font-semibold mb-4">Supply Network</h2>

          {nodes.length && edges.length ? (
            <ReactFlow nodes={nodes} edges={edges} fitView>
              <Background />
              <Controls />
            </ReactFlow>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500">
              Graph data not available
            </div>
          )}

          {/* Legend */}
          <div className="flex gap-6 mt-4 text-sm">
            <span className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-500"></div>
              Delayed / Critical
            </span>
            <span className="flex items-center gap-2">
              <div className="w-4 h-4 bg-yellow-400"></div>
              Low Pressure
            </span>
            <span className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-500"></div>
              Normal
            </span>
          </div>
        </div>

        {/* RIGHT */}
        <div className="space-y-5">

          {/* Supply Status */}
          <div className="bg-white p-4 rounded-lg shadow">
            <h3 className="font-semibold mb-3">Supply Status</h3>
            <div className="w-full bg-gray-200 h-3 rounded-full mb-2">
              <div
                className="bg-green-500 h-3 rounded-full"
                style={{ width: `${data.stats.areasOnTime}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-sm">
              <span>On-Time: {data.stats.areasOnTime}%</span>
              <span className="text-red-500">
                Delayed: {100 - data.stats.areasOnTime}%
              </span>
            </div>
          </div>

          {/* Reliability */}
          <div className="bg-white p-4 rounded-lg shadow">
            <h3 className="font-semibold mb-3">Reliability Index</h3>

            <div className="mb-3">
              <div className="w-full bg-gray-200 h-3 rounded-full">
                <div
                  className="bg-green-500 h-3 rounded-full"
                  style={{ width: `${data.reliability.zoneA}%` }}
                ></div>
              </div>
              <p className="text-sm mt-1">{data.reliability.zoneA}%</p>
            </div>

            <div>
              <div className="w-full bg-gray-200 h-3 rounded-full">
                <div
                  className="bg-yellow-400 h-3 rounded-full"
                  style={{ width: `${data.reliability.zoneB}%` }}
                ></div>
              </div>
              <p className="text-sm mt-1">{data.reliability.zoneB}%</p>
            </div>
          </div>

          
          {/* Risk Alerts */}
<div className="bg-white p-4 rounded-lg shadow">
  <h3 className="font-semibold mb-3">Risk Alerts</h3>

  <div className="flex items-end gap-4 h-40">
    {data.riskAlerts.map((r, i) => {
      const [area, level] = r;

      // Color based on risk level
      const color =
        level >= 4
          ? "#ef4444" // red → high risk
          : level === 3
          ? "#f87171" // orange → moderate-high
          : level === 2
          ? "#facc15" // yellow → moderate
          : "#3b82f6"; // blue → low

      // Height proportional to risk value, max 100px
      const height = Math.min(level * 25, 100);

      return (
        <div key={i} className="flex flex-col items-center">
          <div
            className="w-8 rounded-t"
            style={{ height: `${height}px`, backgroundColor: color }}
          ></div>
          <span className="text-xs mt-1 text-center">{area}</span>
        </div>
      );
    })}
  </div>

  {/* Legend */}
  <div className="flex gap-3 mt-3 text-xs">
    <span className="flex items-center gap-1">
      <div className="w-3 h-3 bg-red-500 rounded-sm"></div> High
    </span>
    <span className="flex items-center gap-1">
      <div className="w-3 h-3 bg-orange-400 rounded-sm"></div> Moderate-High
    </span>
    <span className="flex items-center gap-1">
      <div className="w-3 h-3 bg-yellow-400 rounded-sm"></div> Moderate
    </span>
    <span className="flex items-center gap-1">
      <div className="w-3 h-3 bg-blue-500 rounded-sm"></div> Low
    </span>
  </div>
</div>

        </div>

      </div>
    </div>
  );
};

export default Dashboard;