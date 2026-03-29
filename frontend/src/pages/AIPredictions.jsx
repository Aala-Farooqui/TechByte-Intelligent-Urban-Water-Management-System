import React, { useEffect, useState } from "react";
import Charts from "../components/Charts";
import StatsCards from "../components/StatsCards";
import { motion } from "framer-motion";

const getRiskColor = (risk) => {
  if (risk > 70) return "text-red-500 font-semibold";
  if (risk > 40) return "text-yellow-500 font-semibold";
  return "text-green-500 font-semibold";
};

const getBadge = (risk) => {
  if (risk > 70) return "bg-red-100 text-red-600";
  if (risk > 40) return "bg-yellow-100 text-yellow-600";
  return "bg-green-100 text-green-600";
};

const Skeleton = () => (
  <div className="animate-pulse space-y-3">
    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
    <div className="h-4 bg-gray-200 rounded w-5/6"></div>
  </div>
);

const AIPredictions = () => {
  const [data, setData] = useState(null);
  const [selectedArea, setSelectedArea] = useState("");
  const [recommendation, setRecommendation] = useState("");
  const [loadingRecommendation, setLoadingRecommendation] = useState(false);

  // ------------------- FETCH PREDICTIONS ONCE -------------------
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch("http://127.0.0.1:8000/api/predictions");
        const data = await res.json();
        setData(data);
        setSelectedArea(Object.keys(data.forecast)[0]);
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
  }, []);

  // ------------------- FETCH RECOMMENDATION FOR SELECTED AREA -------------------
  const fetchRecommendation = async (area) => {
    setLoadingRecommendation(true);
    setRecommendation("");

    try {
      const res = await fetch(`http://127.0.0.1:8000/api/recommendations/${area}`);
      const data = await res.json();
      setRecommendation(data.recommendation);
    } catch {
      setRecommendation("❌ Failed to fetch recommendation");
    }

    setLoadingRecommendation(false);
  };

  if (!data) return <div className="p-6"><Skeleton /></div>;

  const riskChart = {
    labels: data.predictions.map((p) => p.area),
    datasets: [
      {
        label: "Delay Risk %",
        data: data.predictions.map((p) => p.delayRisk),
        backgroundColor: data.predictions.map((p) =>
          p.delayRisk > 70 ? "#ef4444" : p.delayRisk > 40 ? "#facc15" : "#22c55e"
        ),
        borderRadius: 6,
      },
    ],
  };

  const forecastChart = {
    labels: ["T+1", "T+2", "T+3", "T+4", "T+5"],
    datasets: [
      {
        label: `${selectedArea} Forecast`,
        data: data.forecast[selectedArea] || [],
        borderColor: "#3b82f6",
        backgroundColor: "rgba(59,130,246,0.2)",
        tension: 0.4,
        fill: true,
      },
    ],
  };

  const stats = [
    { title: "High Risk Zones", value: data.stats.highRiskZones, color: "bg-gradient-to-r from-red-500 to-red-400" },
    { title: "Avg Risk", value: data.stats.avgRisk + "%", color: "bg-gradient-to-r from-yellow-400 to-yellow-300" },
    { title: "Total Areas", value: data.stats.totalAreas, color: "bg-gradient-to-r from-blue-500 to-blue-400" },
  ];

  return (
    <div className="flex-1 min-h-screen p-6 bg-gradient-to-br from-gray-50 to-gray-100">
      <motion.h1 initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-3xl font-bold mb-6">
        🚀 AI Supply Chain Intelligence
      </motion.h1>

      <StatsCards customStats={stats} />

      {/* MAIN GRID */}
      <div className="grid grid-cols-3 gap-6 mt-6">
        {/* TABLE */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="col-span-2 bg-white/80 backdrop-blur p-5 rounded-2xl shadow-xl border h-[60vh] flex flex-col">
          <h2 className="text-lg font-semibold mb-4">ML Delay Predictions</h2>
          <div className="overflow-y-auto flex-1">
            <table className="w-full text-left">
              <thead className="sticky top-0 bg-white text-gray-500 text-sm">
                <tr>
                  <th>Area</th>
                  <th>Risk</th>
                  <th>Pressure</th>
                  <th>Confidence</th>
                </tr>
              </thead>
              <tbody>
                {data.predictions.map((p, i) => (
                  <tr key={i} className="border-b hover:bg-gray-50 transition">
                    <td className="py-2">{p.area}</td>
                    <td className={getRiskColor(p.delayRisk)}>{p.delayRisk}%</td>
                    <td><span className={`px-2 py-1 rounded text-xs ${getBadge(p.delayRisk)}`}>{p.pressure}</span></td>
                    <td>{p.confidence}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* RIGHT PANEL */}
        <div className="space-y-5 h-[60vh] flex flex-col">
          {/* ANOMALIES */}
          <div className="bg-white/80 backdrop-blur p-4 rounded-2xl shadow-xl border flex-1 overflow-y-auto">
            <h3 className="font-semibold mb-3 text-red-500">⚠ Anomalies</h3>
            {data.anomalies.filter(a => !a.startsWith("ALERT")).length === 0 ? (
              <p className="text-gray-400 text-sm">No anomalies detected</p>
            ) : (
              data.anomalies.filter(a => !a.startsWith("ALERT")).map((a, i) => (
                <p key={i} className="text-red-500 text-sm mb-1">• {a}</p>
              ))
            )}
            <h3 className="font-semibold mt-3 mb-2 text-yellow-500">⚠ Alerts</h3>
            {data.anomalies.filter(a => a.startsWith("ALERT")).map((a, i) => (
              <p key={i} className="text-yellow-600 text-sm mb-1">• {a.replace("ALERT: ", "")}</p>
            ))}
          </div>

          {/* RECOMMENDATIONS */}
          <div className="bg-white/80 backdrop-blur p-4 rounded-2xl shadow-xl border flex-1 overflow-y-auto">
            <h3 className="font-semibold mb-3 text-blue-500">💡 Recommendations</h3>

            <div className="flex mb-3">
              <select className="border px-2 py-1 rounded mr-2" value={selectedArea} onChange={e => setSelectedArea(e.target.value)}>
                {Object.keys(data.forecast).map(area => (
                  <option key={area} value={area}>{area}</option>
                ))}
              </select>
              <button onClick={() => fetchRecommendation(selectedArea)} className="bg-blue-600 text-white px-4 py-1 rounded hover:bg-blue-700 transition">
                Fetch Recommendations
              </button>
            </div>

            {loadingRecommendation && <Skeleton />}
            {recommendation && <p className="text-sm mt-2 bg-gray-50 p-2 rounded border">{recommendation}</p>}

            {/* Static recommendations */}
            {data.recommendations.map((r, i) => (
              <p key={i} className="text-sm mt-1">• {r}</p>
            ))}
          </div>
        </div>
      </div>

      {/* CHARTS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        <div className="bg-white/80 backdrop-blur p-4 rounded-2xl shadow-xl border">
          <Charts type="bar" title="Current Risk" data={riskChart} />
        </div>
        <div className="bg-white/80 backdrop-blur p-4 rounded-2xl shadow-xl border">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">Future Forecast</h3>
            <select className="border px-2 py-1 rounded" value={selectedArea} onChange={e => setSelectedArea(e.target.value)}>
              {Object.keys(data.forecast).map(area => (
                <option key={area} value={area}>{area}</option>
              ))}
            </select>
          </div>
          <Charts type="line" title={`${selectedArea} Forecast`} data={forecastChart} />
        </div>
      </div>
    </div>
  );
};

export default AIPredictions;