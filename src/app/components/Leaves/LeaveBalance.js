"use client";

import React, { useState } from "react";
import { Search, Download, Settings2, History } from "lucide-react";

const LEAVE_DATA = [
  {
    name: "Hassan Bukhari",
    "Casual Leave": 14,
    "Sick Leave": "-",
    "Annual": 20,
    "Earned": 5,
    "Optional": 3,
    "Maternity Leave": 0,
    "Paternity Leave": "-",
    "Comp Off": 2,
    "Study Leave": "-",
    "Unpaid Leave": 1,
    "Special Leave": 0,
    jd: "Senior Software Engineer",
  },
  {
    name: "Lilly Williams",
    "Casual Leave": 14,
    "Sick Leave": "-",
    "Annual": 15,
    "Earned": 6,
    "Optional": 2,
    "Maternity Leave": "-",
    "Paternity Leave": 0,
    "Comp Off": 3,
    "Study Leave": 1,
    "Unpaid Leave": 0,
    "Special Leave": "-",
    jd: "UI/UX Designer",
  },
  {
    name: "Clarkson Walter",
    "Casual Leave": 14,
    "Sick Leave": "-",
    "Annual": 10,
    "Earned": 3,
    "Optional": 0,
    "Maternity Leave": 0,
    "Paternity Leave": 0,
    "Comp Off": "-",
    "Study Leave": 2,
    "Unpaid Leave": "-",
    "Special Leave": 1,
    jd: "Product Manager",
  },
  {
    name: "Ethen Anderson",
    "Casual Leave": 14,
    "Sick Leave": "-",
    "Annual": 12,
    "Earned": 4,
    "Optional": 1,
    "Maternity Leave": "-",
    "Paternity Leave": 0,
    "Comp Off": 2,
    "Study Leave": "-",
    "Unpaid Leave": 1,
    "Special Leave": 0,
    jd: "DevOps Specialist",
  },
  {
    name: "Andrew Turner",
    "Casual Leave": 14,
    "Sick Leave": "-",
    "Annual": 18,
    "Earned": 7,
    "Optional": 2,
    "Maternity Leave": 0,
    "Paternity Leave": "-",
    "Comp Off": 1,
    "Study Leave": 0,
    "Unpaid Leave": "-",
    "Special Leave": 0,
    jd: "Technical Lead",
  },
  {
    name: "Ember Johnson",
    "Casual Leave": 14,
    "Sick Leave": "-",
    "Annual": 20,
    "Earned": 5,
    "Optional": 3,
    "Maternity Leave": "-",
    "Paternity Leave": 0,
    "Comp Off": 2,
    "Study Leave": "-",
    "Unpaid Leave": 0,
    "Special Leave": 1,
    jd: "Data Scientist",
  },
  {
    name: "Hazel Carter",
    "Casual Leave": 14,
    "Sick Leave": 0,
    "Annual": 5,
    "Earned": 0,
    "Optional": 0,
    "Maternity Leave": "-",
    "Paternity Leave": 0,
    "Comp Off": 0,
    "Study Leave": "-",
    "Unpaid Leave": 1,
    "Special Leave": 0,
    jd: "QA Engineer",
  },
  {
    name: "Asher Miller",
    "Casual Leave": 14,
    "Sick Leave": "-",
    "Annual": 14,
    "Earned": 4,
    "Optional": 1,
    "Maternity Leave": 0,
    "Paternity Leave": 0,
    "Comp Off": 2,
    "Study Leave": "-",
    "Unpaid Leave": 0,
    "Special Leave": "-",
    jd: "Backend Developer",
  },
];

export default function LeaveBalance() {
  const [searchQuery, setSearchQuery] = useState("");

  const leaveTypes = LEAVE_DATA.length > 0
    ? Object.keys(LEAVE_DATA[0]).filter((key) => key !== "name" && key !== "jd")
    : [];

  const filteredData = LEAVE_DATA.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getInitials = (name) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <div className="flex flex-col h-screen w-full bg-[#FDFDFF] font-sans text-slate-900 overflow-hidden selection:bg-blue-100">
      {/* --- HEADER --- */}
      <header className="flex-none w-full bg-white/80 backdrop-blur-md border-b border-slate-100 px-8 py-8 z-[100]">
        <div className="max-w-[1600px] mx-auto flex justify-center">
          <div className="relative w-full max-w-2xl group flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-all duration-300" size={18} />
              <input
                type="text"
                placeholder="Search employee name..."
                className="w-full pl-16 pr-8 py-4.5 bg-slate-50 border border-transparent rounded-[24px] text-[15px] font-medium focus:ring-4 focus:ring-blue-500/5 focus:bg-white focus:border-blue-200 transition-all outline-none shadow-sm placeholder:text-slate-400"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button className="p-4.5 bg-blue-600 hover:bg-blue-700 text-white rounded-[20px] shadow-lg shadow-blue-200 transition-all active:scale-95 flex items-center justify-center shrink-0">
              <Download size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* --- MAIN --- */}
      <main className="flex-1 w-full p-6 md:p-12 flex flex-col overflow-hidden">
       <div className="flex-1 w-full mx-auto bg-white rounded-[48px] border border-slate-100 shadow-[0_40px_100px_rgba(0,0,0,0.03)] flex flex-col overflow-hidden max-w-full sm:max-w-[640px] md:max-w-[768px] lg:max-w-[1024px] xl:max-w-[1280px] 2xl:max-w-[1400px]">


          {/* HORIZONTAL SCROLL WRAPPER */}
          <div className="overflow-x-auto scrollbar-hide">
            <div className="w-[1000px] min-w-max">
              <table className="w-full border-separate border-spacing-0">
                <thead className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm">
                  <tr>
                    <th className="px-10 py-6 text-[9px] font-black text-slate-400 uppercase tracking-[0.25em] text-left sticky left-0 bg-white z-30 border-b border-slate-50">
                      Employee Profile
                    </th>
                    {leaveTypes.map((type) => (
                      <th key={type} className="px-4 py-6 text-[9px] font-black text-slate-400 uppercase tracking-[0.25em] text-center min-w-[120px] border-b border-slate-50">
                        {type}
                      </th>
                    ))}
                    <th className="px-10 py-6 text-[9px] font-black text-slate-400 uppercase tracking-[0.25em] text-right sticky right-0 bg-white z-30 border-b border-slate-50">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-50/80">
                  {filteredData.map((row, index) => (
                    <tr key={index} className="group hover:bg-blue-50/30 transition-all duration-300">
                      {/* PROFILE */}
                      <td className="px-10 py-4 sticky left-0 bg-white group-hover:bg-[#FCFDFF] z-10 border-r border-slate-50/50">
                        <div className="flex items-center gap-4">
                          <div className="size-10 rounded-[14px] bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center text-white text-[11px] font-bold shadow-md shadow-blue-100 shrink-0 transform group-hover:scale-105 transition-transform duration-300">
                            {getInitials(row.name)}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[13px] font-bold text-slate-900 group-hover:text-blue-700 transition-colors whitespace-nowrap">
                              {row.name}
                            </span>
                            <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-tight">
                              {row.jd || "Employee"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* LEAVE CELLS */}
                      {leaveTypes.map((type) => (
                        <td key={type} className="px-4 py-4 text-center">
                          <span className={`inline-flex items-center justify-center min-w-[40px] h-8 px-3 rounded-[10px] text-[11px] font-black border transition-all duration-300 ${
                            row[type] !== "-" && row[type] !== 0
                              ? "bg-blue-50 text-blue-600 border-blue-100"
                              : "text-slate-200 border-transparent opacity-40"
                          }`}>
                            {row[type]}
                          </span>
                        </td>
                      ))}

                      {/* ACTIONS */}
                      <td className="px-10 py-4 text-right sticky right-0 bg-white z-10 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 text-slate-600 hover:bg-blue-600 hover:text-white rounded-lg transition-all duration-200 group/btn">
                            <Settings2 size={13} className="group-hover/btn:rotate-45 transition-transform" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Customize</span>
                          </button>
                          <button className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 text-slate-600 hover:bg-slate-900 hover:text-white rounded-lg transition-all duration-200">
                            <History size={13} />
                            <span className="text-[10px] font-bold uppercase tracking-wider">History</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </main>

      <style jsx global>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        body { font-family: 'Plus Jakarta Sans', sans-serif; }
      `}</style>
    </div>
  );
}
