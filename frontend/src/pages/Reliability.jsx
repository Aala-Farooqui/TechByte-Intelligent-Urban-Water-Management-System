import React, { useEffect, useState } from "react";
import Charts from "../components/Charts.jsx";

const getColor = (value) => {
  if (value > 75) return "bg-green-500";
  if (value > 50) return "bg-yellow-400";
  return "bg-red-500";
};

const Reliability = () => {
  const [areas, setAreas] = useState([]);
  const [selectedArea, setSelectedArea] = useState("");
  const [areaData, setAreaData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fetch dropdown areas
  useEffect(() => {
    fetch("http://127.0.0.1:8000/api/areas")
      .then(res => res.json())
      .then(data => setAreas(data))
      .catch(console.error);
  }, []);

  // Fetch data for selected area
  const handleFetch = async () => {
    if (!selectedArea) return;
    setLoading(true);
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/reliability/${selectedArea}`);
      const result = await res.json();
      setAreaData(result);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-gray-100 min-h-screen p-6">

      <h1 className="text-2xl font-bold mb-6">Reliability & Fairness Panel</h1>

      {/* Area Selection */}
      <div className="mb-6 flex gap-3 items-center">
        <select
          className="border p-2 rounded"
          value={selectedArea}
          onChange={(e) => setSelectedArea(e.target.value)}
        >
          <option value="">Select Area</option>
          {areas.map((a, i) => (
            <option key={i} value={a}>{a}</option>
          ))}
        </select>

        <button
          onClick={handleFetch}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        >
          {loading ? "Loading..." : "Show Metrics"}
        </button>
      </div>

      {areaData && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Metrics */}
          <div className="bg-white p-5 rounded-lg shadow">
            <h2 className="text-lg font-semibold mb-4">{areaData.area}</h2>

            {/* Reliability */}
            <div className="mb-4">
              <div className="flex justify-between text-sm font-semibold">
                <span>Reliability</span>
                <span>{areaData.reliability}%</span>
              </div>
              <div className="w-full bg-gray-200 h-3 rounded">
                <div
                  className={`${getColor(areaData.reliability)} h-3 rounded`}
                  style={{ width: `${areaData.reliability}%` }}
                />
              </div>
            </div>

            {/* Fairness */}
            <div className="mb-4">
              <div className="flex justify-between text-sm font-semibold">
                <span>Fairness</span>
                <span>{areaData.fairness}%</span>
              </div>
              <div className="w-full bg-gray-200 h-3 rounded">
                <div
                  className={`${getColor(areaData.fairness)} h-3 rounded`}
                  style={{ width: `${areaData.fairness}%` }}
                />
              </div>
            </div>

            {/* Issues & Trust */}
            <p className="text-sm mt-2">Issues: {areaData.issues}</p>
            <p className="text-sm">Average Trust: {areaData.trust}%</p>

          </div>

          {/* Chart & AI Insight */}
          <div className="space-y-6">

            {/* Chart */}
            <Charts
              title={`Reliability & Fairness of ${areaData.area}`}
              type="bar"
              data={{
                labels: ["Reliability", "Fairness", "Trust", "Issues"],
                datasets: [
                  {
                    label: "Metrics",
                    data: [
                      areaData.reliability,
                      areaData.fairness,
                      areaData.trust,
                      areaData.issues,
                    ],
                    backgroundColor: [
                      "#22c55e",
                      "#facc15",
                      "#3b82f6",
                      "#ef4444"
                    ]
                  }
                ]
              }}
            />

            {/* AI Insight */}
            <div className="bg-white p-4 rounded-lg shadow">
              <h3 className="font-semibold mb-2">AI Insight</h3>
              <p className="text-sm">{areaData.aiInsight}</p>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default Reliability;