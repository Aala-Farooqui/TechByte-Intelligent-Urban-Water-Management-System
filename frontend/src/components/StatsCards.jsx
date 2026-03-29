import React from "react";

const StatsCards = ({ customStats }) => {

  const defaultStats = [
    { title: "Areas on Time", value: "76%", color: "bg-green-500" },
    { title: "High Risk Zones", value: "3", color: "bg-red-500" },
    { title: "Reports Today", value: "28", color: "bg-blue-500" },
    { title: "Current Demand", value: "High", color: "bg-yellow-400" },
  ];

  const stats = customStats || defaultStats;

  return (
    <div className="grid grid-cols-4 gap-5 mb-6">
      {stats.map((item, index) => (
        <div key={index} className={`${item.color} text-white p-4 rounded-lg shadow`}>
          <p className="text-sm">{item.title}</p>
          <h2 className="text-2xl font-bold">{item.value}</h2>
        </div>
      ))}
    </div>
  );
};

export default StatsCards;