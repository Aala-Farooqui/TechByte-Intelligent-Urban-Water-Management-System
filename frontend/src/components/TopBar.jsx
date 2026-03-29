import React, { useState } from "react";
import { Bell, Search, User } from "lucide-react";
import { useLocation } from "react-router-dom";
import axios from "axios";

const pageTitles = {
  "/": "Dashboard",
  "/reports": "Crowd Reports",
  "/critical": "Critical Path Analysis",
  "/ai": "AI Predictions",
  "/simulation": "Simulation",
  "/reliability": "Reliability",
  "/admin": "Admin",
};

function TopBar({ toggleSidebar }) {
  const location = useLocation();
  const title = pageTitles[location.pathname] || "Dashboard";

  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setAnswer("");

    try {
      const res = await axios.post("http://localhost:8000/query", {
        query: query,
      });

      setAnswer(res.data.answer);
    } catch (error) {
      setAnswer("❌ Failed to fetch answer.");
    }

    setLoading(false);
  };

  return (
    <div className="w-full bg-white shadow px-6 py-4 flex flex-col gap-4">

      {/* 🔹 Top Row */}
      <div className="flex items-center justify-between">

        {/* LEFT: Hamburger + Title */}
        <div className="flex items-center gap-4">
          {/* ☰ Sidebar Toggle */}
          <button
            onClick={toggleSidebar}
            className="text-xl text-gray-700"
          >
            ☰
          </button>

          <h2 className="text-lg font-semibold text-gray-700">
            {title}
          </h2>
        </div>

        {/* RIGHT */}
        <div className="flex items-center gap-5">

          {/* Notification */}
          <div className="relative cursor-pointer">
            <Bell size={20} className="text-gray-600" />
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs px-1 rounded-full">
              3
            </span>
          </div>

          {/* Profile */}
          <div className="flex items-center gap-2 cursor-pointer">
            <div className="w-8 h-8 bg-blue-600 text-white flex items-center justify-center rounded-full">
              <User size={16} />
            </div>
            <span className="text-sm font-medium text-gray-700">
              Admin
            </span>
          </div>

        </div>
      </div>

      {/* 🔹 Search Bar */}
      <form
        onSubmit={handleSearch}
        className="flex items-center bg-gray-100 px-3 py-2 rounded-lg w-1/3"
      >
        <Search size={18} className="text-gray-500" />
        <input
          type="text"
          placeholder="Ask about your project..."
          className="bg-transparent outline-none ml-2 w-full text-sm"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </form>

      {/* 🔹 AI Answer */}
      {(loading || answer) && (
        <div className="bg-white shadow-lg rounded-xl p-4 w-1/2 border">
          {loading ? (
            <p className="text-gray-500">⏳ Thinking...</p>
          ) : (
            <>
              <h3 className="font-semibold text-gray-700 mb-2">
                AI Insight
              </h3>
              <p className="text-gray-600 text-sm whitespace-pre-line">
                {answer}
              </p>
            </>
          )}
        </div>
      )}

    </div>
  );
}

export default TopBar;