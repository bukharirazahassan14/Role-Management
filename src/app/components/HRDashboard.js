"use client";

import React, { useState, useEffect } from "react";
import {
  Search,
  ChevronDown,
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  UserMinus,
  UserCheck,
  Coffee,
  Sun,
  Timer,
  AlertCircle,
} from "lucide-react";

export default function AttendanceDashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const [absentEmployees, setAbsentEmployees] = useState([]); // Ticker Data
  const [stats, setStats] = useState({ Presents: 0, Late: 0, Absents: 0 }); // Cards Data
  const [isLoading, setIsLoading] = useState(true);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 11 }, (_, i) => currentYear - i);
  
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState("Jan");

  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun", 
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];

  const days = Array.from({ length: 31 }, (_, i) => i + 1);

  // Fetch Ticker Data (No Check-In list)
  useEffect(() => {
    const fetchAbsentUsers = async () => {
      try {
        const response = await fetch("/api/dashboardAttendance/getNoCheckIn", {
          method: "POST",
        });
        const data = await response.json();
        setAbsentEmployees(data);
      } catch (error) {
        console.error("Failed to fetch absent list:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAbsentUsers();
  }, []);

  // Fetch Stats Counts (Presents, Late, Absents)
  useEffect(() => {
    const fetchStatusCounts = async () => {
      try {
        const response = await fetch("/api/dashboardAttendance/statuscounts", {
          method: "POST",
        });
        const data = await response.json();
        setStats(data);
      } catch (error) {
        console.error("Failed to fetch status counts:", error);
      }
    };

    fetchStatusCounts();
  }, []);

  const employeeData = [
    { id: 1, name: "Arjun Sharma", role: "UI Designer", leave: 2, attendance: { 1: "P", 2: "P", 3: "L", 4: "P", 5: "A", 6: "HD", 7: "H", 8: "Late" } },
    { id: 2, name: "Sana Khan", role: "Developer", leave: 0, attendance: { 1: "P", 2: "P", 3: "P", 4: "P", 5: "P", 6: "H", 7: "H", 8: "P" } },
    { id: 3, name: "Dinesh Mehra", role: "Manager", leave: 5, attendance: { 1: "A", 2: "A", 3: "P", 4: "L", 5: "P", 6: "HD", 7: "H", 8: "Late" } },
    { id: 4, name: "Priya Rai", role: "QA Engineer", leave: 1, attendance: { 1: "P", 2: "P", 6: "P", 7: "H", 8: "P" } },
  ];

  const pendingRequests = [
    { id: 11, name: "Arjun S.", date: "Dec 31, 2025", details: "Check In / Out" }, 
    { id: 12, name: "Sana K.", date: "Dec 30, 2025", details: "On Leave" },
    { id: 13, name: "Dinesh M.", date: "Dec 29, 2025", details: "Half Day" },
    { id: 14, name: "Priya R.", date: "Dec 29, 2025", details: "Check In / Out" },
    { id: 15, name: "Rahul V.", date: "Dec 28, 2025", details: "On Leave" },
    { id: 16, name: "Anita B.", date: "Dec 28, 2025", details: "Check In" },
  ];

  const getInitials = (name) => {
    if (!name) return "??";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name[0].toUpperCase();
  };

  const filteredEmployees = employeeData.filter((emp) =>
    emp.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 min-w-0 min-h-screen bg-[#FBFBFE] p-4 md:p-8 font-sans antialiased text-slate-800">
      {/* GLOBAL CSS TO HIDE SCROLLBARS WHILE KEEPING SCROLL FUNCTIONALITY */}
      <style jsx global>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none !important;
        }
        .scrollbar-hide {
          -ms-overflow-style: none !important;
          scrollbar-width: none !important;
        }
      `}</style>
            
      {/* TOP ROW: TICKER + STATS */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
        
        {/* SECTION A: TODAY'S NOT CLOCK IN */}
        <div className={`rounded-3xl border p-6 shadow-[0_8px_30px_rgb(0,0,0,0.02)] flex flex-col justify-center min-w-0 transition-colors duration-500 ${absentEmployees.length > 0 ? 'bg-rose-50/40 border-rose-100' : 'bg-emerald-50 border-emerald-100'}`}>
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <div className={`w-2.5 h-2.5 rounded-full animate-pulse ${absentEmployees.length > 0 ? 'bg-rose-500' : 'bg-emerald-500'}`} />
              <h3 className="font-bold text-slate-700 text-sm uppercase tracking-[0.2em]">Not Clocked In</h3>
            </div>
            <span className={`text-[10px] font-bold uppercase tracking-widest ${absentEmployees.length > 0 ? 'text-rose-400' : 'text-emerald-500'}`}>Live</span>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide items-center justify-center min-h-[80px]">
            {isLoading ? (
               <div className="flex gap-4 w-full">
                 {[1,2,3,4].map(i => (
                   <div key={i} className="w-14 h-14 rounded-2xl bg-rose-100/50 animate-pulse" />
                 ))}
               </div>
            ) : absentEmployees.length > 0 ? (
              <div className="flex gap-4 w-full overflow-x-auto scrollbar-hide">
                {absentEmployees.map((emp, idx) => (
                  <div key={idx} className="flex flex-col items-center min-w-[65px] group">
                    <div className="w-14 h-14 rounded-2xl bg-white border border-rose-100 flex items-center justify-center text-rose-500 font-bold mb-2 shadow-sm relative transition-all duration-300 group-hover:border-rose-400">
                      {getInitials(emp.name)}
                      <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-white rounded-full flex items-center justify-center shadow-sm">
                        <div className="w-1.5 h-1.5 bg-rose-500 rounded-full" />
                      </div>
                    </div>
                    <span className="text-[9px] font-bold text-slate-500 text-center uppercase tracking-wider truncate w-full px-1">
                      {emp.name.split(' ')[0]}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center animate-in fade-in zoom-in duration-500 text-center">
                 <div className="relative mb-3">
                    <div className="absolute inset-0 bg-emerald-200/40 rounded-full animate-ping scale-150 opacity-20" />
                    <div className="relative w-16 h-16 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-2xl flex items-center justify-center shadow-lg transition-transform hover:scale-105">
                      <CheckCircle2 size={32} className="text-white" strokeWidth={3} />
                    </div>
                 </div>
                 <p className="text-xs font-bold text-emerald-900 uppercase tracking-[0.1em]">All Employees Present</p>
                 <p className="text-[10px] font-bold text-emerald-600/70 uppercase tracking-widest mt-0.5">Team Operations 100%</p>
              </div>
            )}
          </div>
        </div>

        {/* THREE STATS CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: "Presents", val: stats.Presents, color: "emerald", icon: UserCheck },
            { label: "Absents", val: stats.Absents, color: "rose", icon: UserMinus },
            { label: "Late", val: stats.Late, color: "orange", icon: Clock },
          ].map((item) => (
            <div key={item.label} className={`bg-${item.color}-50/40 rounded-3xl border border-${item.color}-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.02)] flex flex-col items-center justify-center text-center group transition-all`}>
              <div className={`w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-${item.color}-600 mb-4 shadow-sm group-hover:scale-110 transition-transform`}>
                <item.icon size={24} />
              </div>
              <span className={`text-[10px] font-bold text-${item.color}-600/70 uppercase tracking-[0.2em] mb-1`}>{item.label}</span>
              <span className="text-2xl font-bold text-slate-800 tracking-tight">{item.val}</span>
            </div>
          ))}
        </div>
      </div>

     <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-8">
  {/* ATTENDANCE ANALYSIS CHART - MODERNIZED */}
  <div className="lg:col-span-12 xl:col-span-8 bg-white rounded-3xl border border-slate-100 p-6 md:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.02)] flex flex-col min-w-0 min-h-[450px]">
    <div className="flex justify-between items-start mb-10">
      <div>
        <h3 className="font-bold text-slate-700 text-sm uppercase tracking-[0.2em]">Attendance Analysis</h3>
        <p className="text-[10px] text-slate-400 font-bold uppercase mt-1 tracking-wider">Monthly Performance Tracking</p>
      </div>
      <div className="flex items-center gap-6">
        {[
          { label: 'Present', color: 'bg-blue-600' },
          { label: 'Late', color: 'bg-orange-500' },
          { label: 'Absent', color: 'bg-slate-200' }
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{item.label}</span>
          </div>
        ))}
      </div>
    </div>

    {/* CHART CONTAINER */}
    <div className="flex flex-1 gap-6 relative">
      {/* Y-AXIS LABELS */}
      <div className="flex flex-col justify-between text-[10px] font-bold text-slate-300 pb-10 h-64 tracking-tighter">
        <span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span>
      </div>

      {/* BARS & GRID */}
      <div className="flex-1 flex items-end justify-between h-64 relative border-b border-slate-100 pb-4 overflow-x-auto scrollbar-hide">
        {/* LIGHT BACKGROUND GRID LINES */}
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="w-full border-t border-slate-50" />
          ))}
        </div>

        {months.map((month, idx) => {
          const heights = [
            { onTime: "60%", late: "20%", absent: "10%" },
            { onTime: "55%", late: "25%", absent: "15%" },
            { onTime: "65%", late: "15%", absent: "10%" },
            { onTime: "70%", late: "10%", absent: "15%" },
            { onTime: "80%", late: "5%", absent: "10%" },
            { onTime: "45%", late: "30%", absent: "20%" },
            { onTime: "50%", late: "20%", absent: "25%" },
            { onTime: "40%", late: "40%", absent: "15%" },
            { onTime: "70%", late: "15%", absent: "10%" },
            { onTime: "75%", late: "10%", absent: "10%" },
            { onTime: "65%", late: "20%", absent: "10%" },
            { onTime: "60%", late: "15%", absent: "20%" }
          ];
          return (
            <div key={month} className="flex flex-col items-center min-w-[32px] md:flex-1 h-full justify-end group z-10">
              <div className="w-full flex flex-col-reverse rounded-t-xl overflow-hidden max-w-[12px] md:max-w-[14px] h-full bg-slate-50/50 transition-all duration-300 group-hover:scale-x-125">
                <div style={{ height: heights[idx].onTime }} className="bg-blue-600 w-full transition-all duration-500" />
                <div style={{ height: heights[idx].late }} className="bg-orange-500 w-full transition-all duration-500" />
                <div style={{ height: heights[idx].absent }} className="bg-slate-200 w-full transition-all duration-500" />
              </div>
              <span className="text-[10px] text-slate-400 mt-5 font-bold uppercase tracking-widest transition-colors group-hover:text-blue-600">
                {month}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  </div>

  {/* PENDING REQUESTS - MAINTAINED HEIGHT TO MATCH NEW CHART */}
  <div className="lg:col-span-12 xl:col-span-4 bg-indigo-50/30 rounded-3xl border border-indigo-100 p-6 md:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.02)] flex flex-col h-[450px]">
    <h3 className="font-bold text-slate-700 mb-6 text-sm uppercase tracking-[0.2em] flex-shrink-0">
      Pending Requests
    </h3>
    <div className="space-y-4 overflow-y-auto scrollbar-hide flex-1 pr-1">
      {pendingRequests.map((req) => (
        <div key={req.id} className="flex flex-col sm:flex-row items-center justify-between p-4 bg-white rounded-2xl border border-indigo-50 gap-4 shadow-sm hover:border-indigo-200 transition-colors">
          <div className="flex items-center gap-4 truncate">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex-shrink-0 flex items-center justify-center text-[11px] font-bold text-indigo-500 uppercase">
              {req.name[0]}
            </div>
            <div className="truncate">
              <p className="text-xs font-bold text-slate-700 uppercase tracking-wider truncate">{req.name}</p>
              <p className="text-[9px] text-indigo-400 font-bold uppercase tracking-widest mt-1">{req.date}</p>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">{req.details}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button className="p-2 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-500 hover:text-white transition-all">
              <CheckCircle2 size={16} />
            </button>
            <button className="p-2 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all">
              <XCircle size={16} />
            </button>
          </div>
        </div>
      ))}
    </div>
  </div>
</div>

      {/* MASTER ATTENDANCE GRID */}
      <div className="bg-slate-50/50 rounded-3xl border border-slate-200/60 shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden w-full">
        <div className="p-6 pb-0 flex flex-col lg:flex-row gap-6 items-center justify-between">
          <div className="flex flex-col sm:flex-row items-center gap-6 w-full lg:w-auto">
            <h2 className="font-bold text-slate-700 text-sm uppercase tracking-[0.2em] whitespace-nowrap">Attendance Summary</h2>
            
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="bg-white p-1 rounded-2xl border border-slate-200/60 shadow-sm flex overflow-x-auto scrollbar-hide max-w-full">
                {months.map((m) => (
                  <button
                    key={m}
                    onClick={() => setSelectedMonth(m)}
                    className={`px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest flex-shrink-0 transition-all ${
                      selectedMonth === m 
                        ? "bg-blue-600 text-white shadow-md shadow-blue-200" 
                        : "text-slate-400 hover:text-blue-500"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="relative flex-shrink-0">
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="appearance-none bg-white pl-4 pr-10 py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-widest text-slate-600 border border-slate-200/60 shadow-sm outline-none cursor-pointer"
                >
                  {years.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
              </div>
            </div>
          </div>

          <div className="relative w-full lg:w-80 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors" size={18} />
            <input
              type="text"
              placeholder="SEARCH EMPLOYEE..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-6 py-3.5 bg-white border border-slate-200/60 rounded-2xl text-[11px] font-bold uppercase tracking-[0.1em] outline-none focus:ring-4 focus:ring-blue-50 transition-all shadow-sm"
            />
          </div>
        </div>

        <div className="overflow-x-auto w-full mt-6">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-slate-100/50">
                <th className="p-6 sticky left-0 bg-slate-50 z-10 text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] border-b border-slate-200">Employee</th>
                {days.map((d) => (
                  <th key={d} className="p-2 text-center text-[10px] font-bold text-slate-400 min-w-[38px] border-b border-slate-200">{d}</th>
                ))}
                <th className="p-6 text-center text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] border-b border-slate-200">Leave</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((emp) => (
                <tr key={emp.id} className="hover:bg-blue-50/30 transition-colors bg-white/40">
                  <td className="p-6 sticky left-0 bg-white z-10 flex items-center gap-4 border-b border-slate-100">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 flex-shrink-0 flex items-center justify-center text-[11px] font-bold text-slate-500 border border-slate-200/50 shadow-inner uppercase">
                      {getInitials(emp.name)}
                    </div>
                    <div className="truncate">
                      <p className="text-xs font-bold text-slate-700 uppercase tracking-wider leading-tight truncate">{emp.name}</p>
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-[0.1em] mt-0.5 truncate">{emp.role}</p>
                    </div>
                  </td>
                  {days.map((d) => (
                    <td key={d} className="p-1 border-b border-slate-100">
                      <div className="flex justify-center">
                        {emp.attendance[d] === "P" && <CheckCircle2 size={16} className="text-blue-600" />}
                        {emp.attendance[d] === "A" && <XCircle size={16} className="text-rose-600" />}
                        {emp.attendance[d] === "L" && <Coffee size={14} className="text-indigo-600" />}
                        {emp.attendance[d] === "HD" && <Timer size={14} className="text-amber-600" />}
                        {emp.attendance[d] === "Late" && <Clock size={14} className="text-orange-600" />}
                        {emp.attendance[d] === "H" && <Sun size={14} className="text-emerald-600" />}
                        {!emp.attendance[d] && <div className="w-2 h-2 bg-slate-200 rounded-full opacity-30" />}
                      </div>
                    </td>
                  ))}
                  <td className="p-6 text-center border-b border-slate-100">
                    <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-3 py-1.5 rounded-full border border-rose-100 uppercase tracking-widest">
                      {emp.leave}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* LEGEND SECTION */}
        <div className="p-6 bg-slate-50 border-t border-slate-200 flex flex-wrap gap-6 items-center justify-center lg:justify-start">
          {[
            { icon: CheckCircle2, lbl: "Present", color: "blue" },
            { icon: XCircle, lbl: "Absent", color: "rose" },
            { icon: Coffee, lbl: "On Leave", color: "indigo" },
            { icon: Timer, lbl: "Half Day", color: "amber" },
            { icon: Clock, lbl: "Late", color: "orange" },
            { icon: Sun, lbl: "Holiday", color: "emerald" },
          ].map((item) => (
            <div key={item.lbl} className="flex items-center gap-2">
              <div className={`w-6 h-6 bg-${item.color}-50 border border-${item.color}-100 rounded flex items-center justify-center`}>
                <item.icon size={12} className={`text-${item.color}-600`} />
              </div>
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.15em]">{item.lbl}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}