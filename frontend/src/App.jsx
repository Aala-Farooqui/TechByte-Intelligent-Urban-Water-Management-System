import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

// Components
import Sidebar from "./components/Slidebar";
import TopBar from "./components/TopBar";

// Pages
import Dashboard from "./pages/Dashboard";
import CrowdReports from "./pages/CrowdReports";
import CriticalPath from "./pages/CriticalPath";
import AIPredictions from "./pages/AIPredictions";
import Simulation from "./pages/Simulation";
import Reliability from "./pages/Reliability";
import Admin from "./pages/Admin";

function App() {
  const [showSidebar, setShowSidebar] = useState(false);

  return (
    <Router>
      <div className="flex">

        {/* Sidebar (ONLY when clicked) */}
        {showSidebar && (
          <Sidebar closeSidebar={() => setShowSidebar(false)} />
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col">

          {/* TopBar */}
          <TopBar toggleSidebar={() => setShowSidebar(!showSidebar)} />

          {/* Page Content */}
          <div className="p-4">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/reports" element={<CrowdReports />} />
              <Route path="/critical" element={<CriticalPath />} />
              <Route path="/ai" element={<AIPredictions />} />
              <Route path="/simulation" element={<Simulation />} />
              <Route path="/reliability" element={<Reliability />} />
              <Route path="/admin" element={<Admin />} />
            </Routes>
          </div>

        </div>
      </div>
    </Router>
  );
}

export default App;