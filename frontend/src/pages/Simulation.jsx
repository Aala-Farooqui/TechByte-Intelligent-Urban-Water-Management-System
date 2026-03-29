import React, { useState } from "react";
import Charts from "../components/Charts";

const Simulation = () => {
  const [tankCapacity, setTankCapacity] = useState(100);
  const [supplyTime, setSupplyTime] = useState(7);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const runSimulation = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://127.0.0.1:8000/api/simulate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tankCapacity,
          supplyTime,
        }),
      });

      const data = await res.json();
      setResult(data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  // 🔥 Improved Chart Data
  const chartData = result && {
    labels: ["Before", "After"],
    datasets: [
      {
        label: "Total Delay",
        data: [result.totalBefore, result.totalAfter],
        backgroundColor: [
          "rgba(239, 68, 68, 0.7)",   // red
          "rgba(34, 197, 94, 0.7)",  // green
        ],
        borderColor: [
          "rgba(239, 68, 68, 1)",
          "rgba(34, 197, 94, 1)",
        ],
        borderWidth: 2,
        borderRadius: 10,   // 🔥 rounded bars
        barThickness: 50,
      },
    ],
  };

  const chartOptions = {
    plugins: {
      legend: {
        labels: {
          font: { size: 14 },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: "#e5e7eb",
        },
      },
    },
  };

  return (
    <div className="flex-1 bg-gradient-to-br from-gray-100 to-gray-200 min-h-screen p-6">

      <h1 className="text-3xl font-bold mb-6 text-gray-800">
        What-if Simulation
      </h1>

      <div className="grid grid-cols-3 gap-6">

        {/* INPUT */}
        <div className="bg-white p-5 rounded-xl shadow-md space-y-4 hover:shadow-lg transition">

          <h2 className="text-lg font-semibold">Simulation Inputs</h2>

          <div>
            <label className="text-sm">Tank Capacity (%)</label>
            <input
              type="range"
              min="50"
              max="150"
              value={tankCapacity}
              onChange={(e) => setTankCapacity(e.target.value)}
              className="w-full"
            />
            <p className="text-blue-600 font-semibold">{tankCapacity}%</p>
          </div>

          <div>
            <label className="text-sm">Supply Start Time</label>
            <input
              type="range"
              min="5"
              max="10"
              value={supplyTime}
              onChange={(e) => setSupplyTime(e.target.value)}
              className="w-full"
            />
            <p className="text-blue-600 font-semibold">{supplyTime}:00 AM</p>
          </div>

          <button
            onClick={runSimulation}
            disabled={loading}
            className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-2 rounded w-full hover:scale-105 transition"
          >
            {loading ? "Running..." : "Run Simulation"}
          </button>

        </div>

        {/* GRAPH */}
        <div className="bg-white p-5 rounded-xl shadow-md">

          <h2 className="text-lg font-semibold mb-4">
            Delay Comparison
          </h2>

          {result ? (
            <Charts
              type="bar"
              title=""
              data={chartData}
              options={chartOptions}
            />
          ) : (
            <p className="text-gray-500">Run simulation to view graph</p>
          )}

        </div>

        {/* RESULTS */}
        <div className="bg-white p-5 rounded-xl shadow-md space-y-4">

          <h2 className="text-lg font-semibold">Results</h2>

          {result ? (
            <>
              <div className="bg-green-100 p-3 rounded-lg border-l-4 border-green-500">
                <p>
                  Risk Reduced by{" "}
                  <span className="font-bold text-green-600 text-lg">
                    {result.improvement}
                  </span>
                </p>
              </div>

              <div className="bg-blue-100 p-3 rounded-lg border-l-4 border-blue-500">
                <p>
                  Final Risk:{" "}
                  <span className="font-bold text-lg">
                    {result.riskAfter}
                  </span>
                </p>
              </div>

              <div className="bg-yellow-100 p-3 rounded-lg border-l-4 border-yellow-500">
                <p>{result.impact}</p>
              </div>
            </>
          ) : (
            <p className="text-gray-500">
              Run simulation to see results
            </p>
          )}

        </div>

      </div>

      {/* 🔥 AI INSIGHT (UPDATED) */}
      <div className="bg-white p-5 rounded-xl shadow-md mt-6">

        <h3 className="font-semibold mb-3 text-lg">
          🤖 AI Insight
        </h3>

        {result ? (
          <p className="text-gray-700 leading-relaxed whitespace-pre-line">
            {result.aiInsight}
          </p>
        ) : (
          <p className="text-gray-500">No insights yet</p>
        )}

      </div>

    </div>
  );
};

export default Simulation;