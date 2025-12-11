"use client";

import { useState } from "react";
import { Download, Search, Calendar, DollarSign, BarChart3, ChevronDown, ChevronUp } from "lucide-react";

export default function PayrollList() {
  const [year, setYear] = useState(2025);
  const [activeMonth, setActiveMonth] = useState("Dec");
  const [search, setSearch] = useState("");
  const [expandedRows, setExpandedRows] = useState({});

  const toggleRow = (idx) => {
    setExpandedRows({ ...expandedRows, [idx]: !expandedRows[idx] });
  };

  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  const invoices = [
    { name: "Sarah Johnson", role: "Senior Developer", dept: "Engineering", period: "Dec 2025", gross: 9791.66, deductions: 2993.75, net: 6797.91, status: "Paid" },
    { name: "Michael Chen", role: "UI/UX Lead", dept: "Design", period: "Dec 2025", gross: 8100.0, deductions: 2375.0, net: 5725.0, status: "Paid" },
    { name: "Emily Davis", role: "Marketing Manager", dept: "Marketing", period: "Dec 2025", gross: 7830.0, deductions: 2100.9, net: 5729.1, status: "Paid" },
    { name: "James Wilson", role: "Financial Analyst", dept: "Finance", period: "Dec 2025", gross: 8179.67, deductions: 2099.52, net: 6080.15, status: "Paid" },
    { name: "Lisa Anderson", role: "HR Specialist", dept: "HR", period: "Dec 2025", gross: 5883.33, deductions: 1456.67, net: 4426.66, status: "Paid" },
    { name: "Robert Martinez", role: "DevOps Engineer", dept: "Engineering", period: "Dec 2025", gross: 9183.33, deductions: 2737.67, net: 6445.66, status: "Paid" }
  ];

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 md:space-y-8 text-gray-900 bg-[#f9fafb] dark:bg-[#f9fafb] dark:text-gray-900 transition-colors duration-300">

      {/* Stats Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
        {[
          { icon: <Calendar size={28} />, label: "Total Invoices", value: "6" },
          { icon: <DollarSign size={28} />, label: "Total Paid", value: "$35,204.48" },
          { icon: <BarChart3 size={28} />, label: "Average Payroll", value: "$5,867.41" }
        ].map((card, idx) => (
          <div
            key={idx}
            className="rounded-xl bg-white p-4 sm:p-6 md:p-6 border border-gray-200 shadow-sm flex items-center gap-3 md:gap-4 transition transform duration-200 ease-in-out hover:scale-105 hover:shadow-lg hover:-translate-y-1"
          >
            <div className="p-2 sm:p-3 md:p-3 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white transition-transform duration-300 hover:-translate-y-1 hover:rotate-3">
              {card.icon}
            </div>
            <div>
              <p className="text-xs sm:text-sm md:text-sm text-gray-500">{card.label}</p>
              <p className="text-xl sm:text-2xl md:text-3xl font-semibold mt-1 tracking-tight">{card.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters Section */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-gray-200 shadow-sm flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        {/* Year Dropdown */}
        <select
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="px-3 sm:px-4 py-1 sm:py-2 rounded-lg border border-gray-300 bg-white text-gray-900 shadow-sm text-sm sm:text-base"
        >
          <option value="2025">2025</option>
          <option value="2024">2024</option>
        </select>

        {/* Toggle Button Months */}
        <div className="flex gap-1 sm:gap-2 flex-wrap w-full sm:w-auto">
          {months.map((m, i) => {
            const isActive = activeMonth === m;
            return (
              <button
                key={i}
                onClick={() => setActiveMonth(m)}
                className={`px-3 sm:px-4 py-1 sm:py-1.5 rounded-lg text-xs sm:text-sm font-medium transition transform duration-200 ease-in-out ${
                  isActive
                    ? "bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-md animate-pulse"
                    : "bg-white border border-gray-200 text-gray-700 hover:shadow hover:scale-105"
                }`}
              >
                {m}
              </button>
            );
          })}
        </div>

        {/* Search Box */}
        <div className="relative flex-1 sm:flex-none w-full sm:w-auto mt-2 sm:mt-0">
          <Search className="absolute left-3 top-2.5 text-indigo-600" size={18} />
          <input
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 pr-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-900 shadow-sm placeholder-gray-500 w-full sm:w-auto text-sm sm:text-base"
          />
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white p-4 sm:p-6 rounded-xl border border-gray-200 shadow-sm">
        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-full">
            <thead>
              <tr className="text-xs sm:text-sm md:text-sm text-gray-500 border-b">
                <th className="text-left py-2 sm:py-3">Employee</th>
                <th className="text-left py-2 sm:py-3">Department</th>
                <th className="text-left py-2 sm:py-3">Period</th>
                <th className="text-left py-2 sm:py-3">Gross</th>
                <th className="text-left py-2 sm:py-3">Deductions</th>
                <th className="text-left py-2 sm:py-3">Net Pay</th>
                <th className="text-left py-2 sm:py-3">Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {invoices
                .filter(inv => inv.name.toLowerCase().includes(search.toLowerCase()))
                .filter(inv => inv.period.startsWith(activeMonth))
                .map((inv, idx) => (
                  <tr key={idx} className="border-b last:border-0 transition-all duration-300 transform hover:scale-[1.01] hover:shadow-md hover:rounded-xl hover:bg-gradient-to-r hover:from-indigo-50 hover:to-purple-50 text-sm sm:text-base">
                    <td className="py-2 sm:py-4 flex items-center gap-2 sm:gap-3">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-indigo-600 to-purple-600 text-white rounded-full flex items-center justify-center font-semibold transition transform duration-300 ease-in-out hover:scale-110 hover:shadow-lg">
                        {inv.name.split(" ")[0][0]}{inv.name.split(" ")[1][0]}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 text-xs sm:text-sm md:text-sm">{inv.name}</p>
                        <p className="text-[10px] sm:text-xs md:text-xs text-gray-500">{inv.role}</p>
                      </div>
                    </td>
                    <td className="text-gray-700">{inv.dept}</td>
                    <td className="text-gray-700">{inv.period}</td>
                    <td className="font-medium text-gray-900">${inv.gross.toLocaleString()}</td>
                    <td className="text-red-500 font-medium">-${inv.deductions.toLocaleString()}</td>
                    <td className="font-medium text-gray-900">${inv.net.toLocaleString()}</td>
                    <td><span className="px-2 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs bg-green-100 text-green-700 font-medium">{inv.status}</span></td>
                    <td className="text-right">
                      <button className="text-indigo-600 hover:text-indigo-800 transition transform duration-200 hover:scale-110 hover:-translate-y-1">
                        <Download size={20} />
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Table */}
        <div className="md:hidden flex flex-col gap-4">
          {invoices
            .filter(inv => inv.name.toLowerCase().includes(search.toLowerCase()))
            .filter(inv => inv.period.startsWith(activeMonth))
            .map((inv, idx) => (
              <div key={idx} className="bg-white border border-gray-200 rounded-xl shadow-sm transition hover:shadow-md">
                <div
                  className="flex justify-between items-center p-3 cursor-pointer"
                  onClick={() => toggleRow(idx)}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 text-white rounded-full flex items-center justify-center font-semibold transition-transform duration-300 hover:scale-110 hover:shadow-lg">
                      {inv.name.split(" ")[0][0]}{inv.name.split(" ")[1][0]}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{inv.name}</p>
                      <p className="text-xs text-gray-500">{inv.role}</p>
                    </div>
                  </div>
                  <div className="text-indigo-600">
                    {expandedRows[idx] ? <ChevronUp size={18}/> : <ChevronDown size={18}/>}
                  </div>
                </div>

                {/* Collapsible Content */}
                <div
                  className={`overflow-hidden transition-all duration-300 ${
                    expandedRows[idx] ? "max-h-96 p-3" : "max-h-0 p-0"
                  }`}
                >
                  <div className="space-y-1 text-sm text-gray-700">
                    <p><span className="font-medium">Department:</span> {inv.dept}</p>
                    <p><span className="font-medium">Period:</span> {inv.period}</p>
                    <p><span className="font-medium">Gross:</span> ${inv.gross.toLocaleString()}</p>
                    <p><span className="font-medium text-red-500">Deductions:</span> -${inv.deductions.toLocaleString()}</p>
                    <p><span className="font-medium">Net Pay:</span> ${inv.net.toLocaleString()}</p>
                    <p><span className="font-medium bg-green-100 text-green-700 px-2 py-1 rounded-full">{inv.status}</span></p>
                    <div className="text-right mt-1">
                      <button className="text-indigo-600 hover:text-indigo-800 transition transform duration-200 hover:scale-110">
                        <Download size={20} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
        </div>

        <p className="text-xs sm:text-sm text-gray-500 mt-4">
          Showing {invoices.length} invoices
        </p>
      </div>
    </div>
  );
}
