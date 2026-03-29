import React, { useEffect, useState } from "react";

const Admin = () => {
  const [areas, setAreas] = useState([]);
  const [selectedArea, setSelectedArea] = useState("");
  const [supply, setSupply] = useState(100);
  const [message, setMessage] = useState("");

  const [alerts, setAlerts] = useState([]);
  const [risk, setRisk] = useState({});
  const [aiInsight, setAiInsight] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);

  useEffect(() => {
    fetchAreas();
    fetchAlerts();
    fetchRisk();
  }, []);

  const fetchAreas = async () => {
    const res = await fetch("http://127.0.0.1:8000/api/admin/areas");
    const data = await res.json();
    setAreas(data.areas);

    if (data.areas.length > 0) {
      setSelectedArea(data.areas[0]);
    }
  };

  const fetchAlerts = async () => {
    const res = await fetch("http://127.0.0.1:8000/api/admin/alerts");
    const data = await res.json();
    setAlerts(data);
  };

  const fetchRisk = async () => {
    const res = await fetch("http://127.0.0.1:8000/api/admin/risk");
    const data = await res.json();
    setRisk(data);
  };

  const applyControl = async () => {
    await fetch("http://127.0.0.1:8000/api/admin/control", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ area: selectedArea, supply }),
    });

    alert("Control applied");
  };

  const sendAlert = async () => {
    await fetch("http://127.0.0.1:8000/api/admin/alert", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message, area: selectedArea }),
    });

    setMessage("");
    fetchAlerts();
  };

  const getAIInsight = async () => {
    setLoadingAI(true);
    const res = await fetch("http://127.0.0.1:8000/api/admin/ai-insight", {
      method: "POST",
    });
    const data = await res.json();
    setAiInsight(data.result);
    setLoadingAI(false);
  };

  return (
    <div className="flex-1 bg-gradient-to-br from-gray-100 to-blue-50 min-h-screen p-6">

      <h1 className="text-3xl font-bold mb-6 text-blue-700">
        Admin Control Panel
      </h1>

      <div className="grid grid-cols-3 gap-6">

        {/* CONTROL */}
        <div className="bg-white p-5 rounded-2xl shadow-lg space-y-5">
          <h2 className="text-lg font-semibold">System Controls</h2>

          <select
            className="w-full border p-2 rounded"
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
          >
            {areas.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>

          <input
            type="range"
            min="50"
            max="150"
            value={supply}
            onChange={(e) => setSupply(e.target.value)}
            className="w-full"
          />

          <p>Supply: {supply}</p>

          <button
            onClick={applyControl}
            className="bg-blue-600 text-white px-4 py-2 rounded w-full"
          >
            Apply
          </button>
        </div>

        {/* ALERTS */}
        <div className="bg-white p-5 rounded-2xl shadow-lg space-y-4">
          <h2 className="text-lg font-semibold">Alerts</h2>

          <select
            className="w-full border p-2 rounded"
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
          >
            {areas.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>

          <textarea
            className="w-full border p-3 rounded"
            placeholder="Enter alert..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />

          <button
            onClick={sendAlert}
            className="bg-green-600 text-white px-4 py-2 rounded w-full"
          >
            Send Alert
          </button>

          <div>
            <h3 className="font-semibold mt-4">Alerts</h3>

            <ul className="text-sm space-y-2 mt-2">
              {alerts.map((a, i) => (
                <li key={i} className="bg-red-100 p-2 rounded">
                  {a.message} ({a.area})
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* RIGHT */}
        <div className="space-y-5">

          <div className="bg-white p-4 rounded-2xl shadow-lg">
            <h3 className="font-semibold">System Risk</h3>
            <p className="text-red-500">{risk.high || 0} High</p>
            <p className="text-yellow-500">{risk.moderate || 0} Moderate</p>
            <p className="text-green-500">{risk.stable || 0} Stable</p>
          </div>

          <div className="bg-white p-4 rounded-2xl shadow-lg">
            <h3 className="font-semibold">AI Insight</h3>

            <button
              onClick={getAIInsight}
              className="bg-purple-600 text-white px-4 py-2 rounded w-full my-2"
            >
              {loadingAI ? "Analyzing..." : "Get Insight"}
            </button>

            <p className="text-sm">{aiInsight}</p>
          </div>

        </div>

      </div>
    </div>
  );
};

export default Admin;