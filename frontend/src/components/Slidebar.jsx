import React from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  GitBranch,
  Brain,
  Sliders,
  BarChart3,
  Settings
} from "lucide-react";

function Sidebar({ closeSidebar }) {

  const menuItems = [
    { name: "Dashboard", path: "/", icon: <LayoutDashboard size={18} /> },
    { name: "Crowd Reports", path: "/reports", icon: <FileText size={18} /> },
    { name: "Critical Path", path: "/critical", icon: <GitBranch size={18} /> },
    { name: "AI Predictions", path: "/ai", icon: <Brain size={18} /> },
    { name: "Simulation", path: "/simulation", icon: <Sliders size={18} /> },
    { name: "Reliability", path: "/reliability", icon: <BarChart3 size={18} /> },
    { name: "Admin", path: "/admin", icon: <Settings size={18} /> },
  ];

  return (
    <div className="fixed inset-0 flex z-50">

      {/* 🔹 Overlay */}
      <div
        className="absolute inset-0 bg-black opacity-30"
        onClick={closeSidebar}
      />

      {/* 🔹 Sidebar Panel */}
      <div className="relative w-64 h-full bg-blue-900 text-white flex flex-col p-5 shadow-lg">

        {/* Top Section */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold">
            💧 Water System
          </h1>

          <button onClick={closeSidebar}>
            ✖
          </button>
        </div>

        {/* Menu */}
        <nav className="flex flex-col gap-2">
          {menuItems.map((item, index) => (
            <NavLink
              key={index}
              to={item.path}
              onClick={closeSidebar} // 👈 auto close on click
              className={({ isActive }) =>
                `flex items-center gap-3 p-3 rounded-lg transition 
                ${isActive ? "bg-blue-700" : "hover:bg-blue-800"}`
              }
            >
              {item.icon}
              <span className="text-sm">{item.name}</span>
            </NavLink>
          ))}
        </nav>

        {/* Bottom */}
        <div className="mt-auto text-xs text-gray-300">
          <p>AI Powered System</p>
          <p>v1.0</p>
        </div>

      </div>

    </div>
  );
}

export default Sidebar;