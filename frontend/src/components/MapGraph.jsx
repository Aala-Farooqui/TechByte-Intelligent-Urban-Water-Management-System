import React, { useMemo } from "react";
import ReactFlow, {
  Background,
  Controls,
  MarkerType,
} from "reactflow";
import "reactflow/dist/style.css";

const getColor = (status) => {
  if (status === "delayed") return "#ef4444";
  if (status === "low") return "#facc15";
  return "#3b82f6";
};

const MapGraph = ({ data, onNodeClick }) => {
  if (!data) return <div>Loading graph...</div>;

  // 🔥 Nodes
  const nodes = useMemo(() => {
    const criticalSet = new Set(data.criticalPath);

    return data.nodes.map((node, index) => {
      const isCritical = criticalSet.has(node.id);

      return {
        id: node.id,
        data: { label: node.id },

        position: {
          x: (index % 3) * 220,
          y: Math.floor(index / 3) * 140,
        },

        style: {
          background: isCritical
            ? "#ef4444"
            : getColor(node.status),
          color: "white",
          padding: "10px 15px",
          borderRadius: "10px",
          fontWeight: "500",
          border: isCritical ? "3px solid black" : "none",
        },
      };
    });
  }, [data]);

  // 🔥 Edges
  const edges = useMemo(() => {
    const criticalPath = data.criticalPath;
    const criticalEdges = new Set();

    for (let i = 0; i < criticalPath.length - 1; i++) {
      criticalEdges.add(`${criticalPath[i]}-${criticalPath[i + 1]}`);
    }

    return data.edges.map((edge) => {
      const edgeId = `${edge.from}-${edge.to}`;
      const isCritical = criticalEdges.has(edgeId);

      return {
        id: edgeId,
        source: edge.from,
        target: edge.to,
        label: `Delay: ${edge.delay}`,
        style: {
          stroke: isCritical ? "#ef4444" : "#9ca3af",
          strokeWidth: isCritical ? 3 : 1.5,
        },
        animated: edge.delay >= 5,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isCritical ? "#ef4444" : "#9ca3af",
        },
      };
    });
  }, [data]);

  // 🔥 Handle click
  const handleNodeClick = (event, node) => {
    const clicked = data.nodes.find((n) => n.id === node.id);
    if (onNodeClick) onNodeClick(clicked);
  };

  return (
    <div className="bg-white p-5 rounded-lg shadow h-[520px]">

      <h2 className="text-lg font-semibold mb-4">
        {/* Supply Network (Live DAG) */}
      </h2>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        fitView
        onNodeClick={handleNodeClick}
      >
        <Background />
        <Controls />
      </ReactFlow>

      {/* Legend */}
      <div className="flex gap-6 mt-4 text-sm">
        <span className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-500"></div>
          Critical Path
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
  );
};

export default MapGraph;