import React, { useEffect, useState, useCallback } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

const getStatusColor = (status) => {
  if (status === "No Supply") return "bg-red-500";
  if (status === "Low Pressure") return "bg-yellow-400";
  return "bg-blue-500";
};

const COLORS = ["#3b82f6", "#facc15", "#ef4444", "#10b981"];

const CrowdReports = () => {
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({});
  const [insight, setInsight] = useState("Click 'Generate Insight' to fetch AI analysis.");
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false); // Track AI loading state

  const [newReport, setNewReport] = useState({
    area: "",
    time: "",
    pressure: "normal"
  });

  // ✅ Stable Data Fetching
  const fetchData = useCallback(() => {
    fetch("http://127.0.0.1:8000/api/reports")
      .then((res) => res.json())
      .then((data) => setReports(data));

    fetch("http://127.0.0.1:8000/api/reports/stats")
      .then((res) => res.json())
      .then(setStats);
  }, []);

  // ✅ Fixed AI Insight Logic
  const fetchInsights = async () => {
    try {
      setIsGenerating(true);
      setInsight("⏳ Generating AI insight...");

      const res = await fetch("http://127.0.0.1:8000/api/reports/insights?run=true");
      const data = await res.json();

      setInsight(data.insight || "⚠️ AI could not generate insight.");
    } catch (err) {
      // Logic-based fallback if API fails
      const noSupply = reports.filter(r => r.status === "No Supply").length;
      const low = reports.filter(r => r.status === "Low Pressure").length;

      if (noSupply > 2) {
        setInsight("⚠️ Multiple areas facing NO SUPPLY. Immediate action required.");
      } else if (low > 2) {
        setInsight("⚠️ Several areas experiencing LOW PRESSURE.");
      } else {
        setInsight("✅ Water supply is stable across most areas.");
      }
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Removed 5s interval to stop the UI "blinking/shaking"
    // If you want auto-refresh, use a longer interval like 30000 (30 seconds)
  }, [fetchData]);

  const uniqueAreas = [...new Set(reports.map(r => r.area))];

  const filteredReports = reports.filter((r) => {
    const matchArea = filter ? r.area === filter : true;
    const matchSearch = r.area.toLowerCase().includes(search.toLowerCase());
    return matchArea && matchSearch;
  });

  const areaData = Object.values(
    reports.reduce((acc, r) => {
      if (!acc[r.area]) acc[r.area] = { name: r.area, value: 0 };
      acc[r.area].value += 1;
      return acc;
    }, {})
  );

  const handleAddReport = () => {
    fetch("http://127.0.0.1:8000/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newReport)
    }).then(() => {
      setShowModal(false);
      fetchData();
    });
  };

  return (
    <div className="flex-1 bg-gray-100 min-h-screen p-6">
      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold">Water Monitoring Panel</h2>
        <button
          onClick={() => setShowModal(true)}
          className="bg-blue-500 text-white px-4 py-2 rounded shadow hover:bg-blue-600"
        >
          + Add Report
        </button>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded shadow">
          <p className="text-gray-500 text-sm">Total Reports</p>
          <h2 className="text-xl font-bold">{stats.total || 0}</h2>
        </div>
        <div className="bg-red-100 p-4 rounded shadow">
          <p className="text-red-500 text-sm">No Supply</p>
          <h2 className="text-xl font-bold">{stats.no_supply || 0}</h2>
        </div>
        <div className="bg-yellow-100 p-4 rounded shadow">
          <p className="text-yellow-600 text-sm">Low Pressure</p>
          <h2 className="text-xl font-bold">{stats.low_pressure || 0}</h2>
        </div>
        <div className="bg-blue-100 p-4 rounded shadow">
          <p className="text-blue-500 text-sm">Normal</p>
          <h2 className="text-xl font-bold">{stats.normal || 0}</h2>
        </div>
      </div>

      {/* FILTERS */}
      <div className="bg-white p-4 rounded-lg shadow mb-6 flex gap-4">
        <select className="border p-2 rounded" onChange={(e) => setFilter(e.target.value)}>
          <option value="">All Areas</option>
          {uniqueAreas.map((area, index) => (
            <option key={index} value={area}>{area}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Search..."
          className="border p-2 rounded w-64"
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* TABLE */}
        <div className="col-span-2 bg-white p-5 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4">Reports</h2>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b text-gray-600">
                <th className="p-2">Area</th>
                <th className="p-2">Time</th>
                <th className="p-2">Pressure</th>
                <th className="p-2">Status</th>
                <th className="p-2">Trust</th>
              </tr>
            </thead>
            <tbody>
              {filteredReports.map((report) => (
                <tr key={report.id} className={`border-b hover:bg-gray-50 ${report.trust < 50 ? "bg-red-50" : ""}`}>
                  <td className="p-2">{report.area}</td>
                  <td className="p-2">{report.time}</td>
                  <td className="p-2">{report.pressure}</td>
                  <td className="p-2">
                    <span className={`text-white px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(report.status)}`}>
                      {report.status}
                    </span>
                  </td>
                  <td className="p-2">{report.trust}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* RIGHT PANEL */}
        <div className="space-y-5">
          {/* MAP */}
          <div className="bg-white p-4 rounded-lg shadow">
            <h3 className="font-semibold mb-3">Map View</h3>
            <div className="h-48 rounded overflow-hidden">
              <MapContainer center={[19.8762, 75.3433]} zoom={12} scrollWheelZoom={true} className="h-full w-full">
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                {reports.map((r) => r.lat && r.lng ? (
                  <Marker key={r.id} position={[r.lat, r.lng]}>
                    <Popup><b>{r.area}</b><br/>{r.status}</Popup>
                  </Marker>
                ) : null)}
              </MapContainer>
            </div>
          </div>

          {/* PIE CHART */}
          <div className="bg-white p-4 rounded-lg shadow">
            <h3 className="font-semibold mb-3">Area Distribution</h3>
            <div className="h-64">
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={areaData}
                    dataKey="value"
                    outerRadius={70}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    isAnimationActive={false} // Prevents chart "jumping"
                  >
                    {areaData.map((entry, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* AI INSIGHT */}
          <div className="bg-white p-4 rounded-lg shadow">
            <h3 className="font-semibold mb-2">AI Insight</h3>
            <div className="min-h-[60px] mb-4">
               <p className="text-sm text-gray-600">{insight}</p>
            </div>
            <button 
              disabled={isGenerating}
              onClick={fetchInsights}
              className={`w-full py-2 rounded text-white font-medium ${isGenerating ? 'bg-gray-400' : 'bg-purple-600 hover:bg-purple-700'}`}
            >
              {isGenerating ? "Processing..." : "Generate AI Insight"}
            </button>
          </div>
        </div>
      </div>

      {/* MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-[1000]">
          <div className="bg-white p-6 rounded shadow w-96">
            <h2 className="text-lg font-semibold mb-4">Add Report</h2>
            <input placeholder="Area" className="border p-2 w-full mb-2" onChange={(e) => setNewReport({ ...newReport, area: e.target.value })} />
            <input placeholder="Time" className="border p-2 w-full mb-2" onChange={(e) => setNewReport({ ...newReport, time: e.target.value })} />
            <select className="border p-2 w-full mb-4" onChange={(e) => setNewReport({ ...newReport, pressure: e.target.value })}>
              <option value="normal">Normal</option>
              <option value="low">Low Pressure</option>
              <option value="none">No Supply</option>
            </select>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-3 py-1 border rounded">Cancel</button>
              <button onClick={handleAddReport} className="bg-blue-500 text-white px-3 py-1 rounded">Submit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CrowdReports;