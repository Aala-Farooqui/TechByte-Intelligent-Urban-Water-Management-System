import MapGraph from "../components/MapGraph"; 
import React, { useEffect, useState } from "react";


const CriticalPath = () => {
  const [data, setData] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [insight, setInsight] = useState("Click 'Generate Insight' to fetch AI analysis.");
  const [loadingInsight, setLoadingInsight] = useState(false);

  useEffect(() => {
    fetch("http://127.0.0.1:8000/api/graph")
      .then((res) => res.json())
      .then((data) => setData(data))
      .catch((err) => console.error(err));
  }, []);

  const generateInsight = () => {
    setLoadingInsight(true);
    fetch("http://127.0.0.1:8000/api/graph/insights?run=true")
      .then((res) => res.json())
      .then((res) => {
        setInsight(res.insight);
        setLoadingInsight(false);
      })
      .catch((err) => {
        console.error(err);
        setInsight("Error fetching insight.");
        setLoadingInsight(false);
      });
  };

  if (!data) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="flex-1 bg-gray-100 min-h-screen p-6">

      <h1 className="text-2xl font-bold mb-6">Supply Network (Live DAG)</h1>

      <div className="grid grid-cols-3 gap-6">

        {/* LEFT */}
        <div className="col-span-2">
          <MapGraph
            data={data}
            onNodeClick={(node) => setSelectedNode(node)}
          />
        </div>

        {/* RIGHT */}
        <div className="space-y-5">

          
          {/* Node Details */}
<div className="bg-gradient-to-br from-blue-50 to-white p-5 rounded-xl shadow-lg border border-blue-100">
  <h3 className="font-bold text-lg text-blue-700 mb-4 flex items-center">
    <svg className="w-5 h-5 mr-2 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
      <path d="M10 2a8 8 0 108 8 8 8 0 00-8-8zM8 9h4v2H8V9z" />
    </svg>
    Node Details
  </h3>
  {selectedNode ? (
    <div className="space-y-2">
      <p className="text-sm"><b>Name:</b> <span className="text-gray-800">{selectedNode.id}</span></p>
      <p className="text-sm">
        <b>Status:</b>{" "}
        <span className={
          selectedNode.status === "delayed"
            ? "text-red-600 font-semibold"
            : selectedNode.status === "low"
            ? "text-yellow-600 font-semibold"
            : "text-green-600 font-semibold"
        }>
          {selectedNode.status}
        </span>
      </p>
      <p className="text-sm">
        <b>Insight:</b>{" "}
        <span className="italic text-gray-700">
          {selectedNode.status === "delayed"
            ? "Part of critical path causing delays."
            : selectedNode.status === "low"
            ? "Low pressure detected."
            : "Operating normally."}
        </span>
      </p>
    </div>
  ) : (
    <p className="text-gray-400 text-sm italic">
      Click a node on the graph to see details.
    </p>
  )}
</div>

{/* Bottlenecks */}
<div className="bg-gradient-to-br from-red-50 to-white p-5 rounded-xl shadow-lg border border-red-100">
  <h3 className="font-bold text-lg text-red-700 mb-3 flex items-center">
    <svg className="w-5 h-5 mr-2 text-red-500" fill="currentColor" viewBox="0 0 20 20">
      <path d="M8.257 3.099c.366-.446.957-.446 1.323 0l6.857 8.35c.36.438.024 1.051-.662 1.051H2.062c-.686 0-1.022-.613-.662-1.051l6.857-8.35z" />
    </svg>
    Bottleneck Alerts
  </h3>
  <ul className="space-y-1 text-sm">
    {data.bottlenecks.length > 0 ? data.bottlenecks.map((b, i) => (
      <li key={i} className="flex justify-between text-red-600 bg-red-50 p-2 rounded">
        <span>{b.from} → {b.to}</span>
        <span className="font-semibold">{b.delay}</span>
      </li>
    )) : (
      <li className="text-gray-400 italic">No critical bottlenecks detected.</li>
    )}
  </ul>
</div>

{/* Critical Path */}
<div className="bg-gradient-to-br from-yellow-50 to-white p-5 rounded-xl shadow-lg border border-yellow-100">
  <h3 className="font-bold text-lg text-yellow-700 mb-3 flex items-center">
    <svg className="w-5 h-5 mr-2 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
      <path d="M10 2l6 6-6 6-6-6 6-6z" />
    </svg>
    Current Critical Path
  </h3>
  <p className="text-sm text-gray-800 font-medium">{data.criticalPath.join(" → ")}</p>
  <p className="text-sm mt-2 text-red-600 font-semibold">Total Delay: {data.totalDelay}</p>
</div>

{/* AI Insight Section */}
<div className="bg-gradient-to-br from-green-50 to-white p-5 rounded-xl shadow-lg border border-green-100">
  <h3 className="font-bold text-lg text-green-700 mb-3 flex items-center justify-between">
    <span className="flex items-center">
      <svg className="w-5 h-5 mr-2 text-green-500" fill="currentColor" viewBox="0 0 20 20">
        <path d="M2 5a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V5z" />
      </svg>
      AI Insight
    </span>
    <button
      onClick={generateInsight}
      className="bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600 text-sm font-semibold"
    >
      {loadingInsight ? "Generating..." : "Generate Insight"}
    </button>
  </h3>
  <pre className="text-sm whitespace-pre-wrap text-gray-800">{insight}</pre>
</div>

        </div>
      </div>
    </div>
  );
};

export default CriticalPath;