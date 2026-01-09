"use client";

import React, { useState, useEffect } from "react";
import {
  Search,
  ChevronDown,
  CheckCircle2,
  XCircle,
  Clock,
  UserMinus,
  UserCheck,
  Coffee,
  Sun,
  Timer,
  Activity,
  Layers,
  Calendar,
  RefreshCw,
} from "lucide-react";

 const monthsMap = {
    Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6,
    Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12,
  };

export default function AttendanceDashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const [absentEmployees, setAbsentEmployees] = useState([]);
  const [stats, setStats] = useState({ Presents: 0, Late: 0, Absents: 0 });
  const [checkInTimeline, setCheckInTimeline] = useState([]); // Binded to API
  const [pendingRequests, setPendingRequests] = useState([]); // Fetched from API
  const [monthlyData, setMonthlyData] = useState([]); // ✅ Binded to Matrix API
  const [isLoading, setIsLoading] = useState(true);
  const [isMatrixLoading, setIsMatrixLoading] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "" });

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 11 }, (_, i) => currentYear - i);

  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState("Jan");

 
  const months = Object.keys(monthsMap);
  const days = Array.from({ length: 31 }, (_, i) => i + 1);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [absentRes, statsRes, timelineRes, queueRes] = await Promise.all([
          fetch("/api/dashboardAttendance/getNoCheckIn", { method: "POST" }),
          fetch("/api/dashboardAttendance/statuscounts", { method: "POST" }),
          fetch("/api/dashboardAttendance/getCheckIn", { method: "POST" }),
          fetch("/api/dashboardAttendance/regularization", { method: "POST" }),
        ]);

        const absentData = await absentRes.json();
        const statsData = await statsRes.json();
        const timelineData = await timelineRes.json();
        const queueData = await queueRes.json();

        setAbsentEmployees(absentData);
        setStats(statsData);
        setCheckInTimeline(timelineData);
        setPendingRequests(queueData);
      } catch (error) {
        console.error("Dashboard fetch error:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  // ✅ NEW EFFECT: Fetch Monthly Insights when Year/Month changes
  useEffect(() => {
    const fetchMonthlyMatrix = async () => {
      setIsMatrixLoading(true);
      try {
        const res = await fetch("/api/dashboardAttendance/monthlyinsights", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            year: selectedYear, 
            month: monthsMap[selectedMonth] 
          }),
        });
        const data = await res.json();
        if (Array.isArray(data)) {
          setMonthlyData(data);
        }
      } catch (error) {
        console.error("Matrix fetch error:", error);
      } finally {
        setIsMatrixLoading(false);
      }
    };
    fetchMonthlyMatrix();
  }, [selectedYear, selectedMonth]);

  const handleRequestStatus = async (requestId, status, userId) => {
    if (!requestId || !status || !userId) return;

    try {
      const res = await fetch(
        "/api/dashboardAttendance/regularization/approvedecline",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requestId, status, userId }), // Added userId
        }
      );

      const data = await res.json();

      if (data.success) {
        setPendingRequests((prev) => prev.filter((r) => r.id !== requestId));
        setToast({
          message: `Request ${status} successfully!`,
          type: "success",
        });
      } else {
        setToast({ message: data.error || "Failed", type: "error" });
      }
    } catch (err) {
      setToast({ message: "Network Error", type: "error" });
    }

    setTimeout(() => setToast({ message: "", type: "" }), 3000);
  };

  const getInitials = (name) => {
    if (!name) return "??";
    const parts = name.trim().split(" ");
    return parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : name[0].toUpperCase();
  };

  // ✅ Updated Filter: Uses monthlyData from API instead of local employeeData
  const filteredEmployees = monthlyData.filter((emp) =>
    emp.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full min-h-screen bg-[#F9FAFB] p-4 md:p-6 font-sans antialiased text-slate-900 overflow-x-hidden">
      <style jsx global>{`
        .scrollbar-hide::-webkit-scrollbar { display: none !important; }
        .scrollbar-hide { -ms-overflow-style: none !important; scrollbar-width: none !important; }
        .modern-shadow { shadow-sm shadow-slate-200/50; }
      `}</style>

      {/* ---------------- TOAST ---------------- */}
      {toast.message && (
        <div
          className={`fixed top-6 right-6 px-6 py-4 rounded-xl text-white font-bold z-50 transition-all duration-300 ${
            toast.type === "success" ? "bg-emerald-500" : "bg-rose-500"
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* TOP ROW: TICKER + STATS */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        {/* LIVE MONITORING CARD */}
        <div className="rounded-[2rem] border border-white bg-white/70 backdrop-blur-md p-7 shadow-[0_8px_30px_rgba(0,0,0,0.04)] relative overflow-hidden">
          <div className="flex justify-between items-center mb-8">
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200/50">
                <Activity size={20} className="text-white" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-[14px] uppercase tracking-[0.12em] leading-none">
                  Today&apos;s Not Check In
                </h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase mt-1.5 tracking-widest">
                  Real-time Feed
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 px-4 py-1.5 bg-rose-50/50 border border-rose-100/50 rounded-full">
              <div className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
              </div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-600">
                Attendance Alert
              </span>
            </div>
          </div>

          <div className="flex gap-5 overflow-x-auto pb-2 scrollbar-hide items-start justify-start min-h-[120px]">
            {isLoading ? (
              <div className="flex gap-5 w-full">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex flex-col items-center">
                    <div className="w-16 h-16 rounded-[1.5rem] bg-slate-100/80 animate-pulse mb-3" />
                    <div className="w-10 h-2 bg-slate-100 rounded-full animate-pulse" />
                  </div>
                ))}
              </div>
            ) : absentEmployees.length > 0 ? (
              <div className="flex gap-6 pl-1">
                {absentEmployees.map((emp, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col items-center min-w-[75px] group"
                  >
                    <div className="relative">
                      <div className="w-16 h-16 rounded-[1.5rem] bg-white border border-slate-100 flex items-center justify-center text-slate-400 font-bold text-sm mb-3 shadow-sm ring-4 ring-slate-50 group-hover:ring-blue-50 group-hover:border-blue-400 group-hover:text-blue-600 group-hover:-translate-y-1.5 transition-all duration-500">
                        {getInitials(emp.name)}
                      </div>
                      <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-white border border-slate-100 rounded-lg flex items-center justify-center shadow-sm">
                        <UserMinus
                          size={10}
                          className="text-slate-400 group-hover:text-rose-500"
                        />
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-slate-500 text-center uppercase tracking-tight group-hover:text-slate-800 transition-colors">
                      {emp.name.split(" ")[0]}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-5 w-full bg-emerald-500/[0.03] p-6 rounded-[2rem] border border-emerald-500/10">
                <div className="w-14 h-14 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-xl shadow-emerald-200/50 ring-4 ring-emerald-50">
                  <CheckCircle2
                    size={24}
                    className="text-white"
                    strokeWidth={2.5}
                  />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800 uppercase tracking-tight">
                    Team fully active
                  </p>
                  <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mt-1">
                    All Employees are Clocked In
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* STATS CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              label: "Presents",
              val: stats.Presents,
              icon: UserCheck,
              color: "bg-blue-500",
              shadow: "shadow-blue-100",
            },
            {
              label: "Absents",
              val: stats.Absents,
              icon: UserMinus,
              color: "bg-rose-500",
              shadow: "shadow-rose-100",
            },
            {
              label: "Late",
              val: stats.Late,
              icon: Clock,
              color: "bg-orange-500",
              shadow: "shadow-orange-100",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-white/80 backdrop-blur-sm rounded-[2.2rem] border border-white p-7 flex flex-col items-center justify-center text-center group shadow-[0_8px_30px_rgba(0,0,0,0.02)] hover:shadow-[0_20px_40px_rgba(0,0,0,0.04)] hover:-translate-y-1 transition-all duration-500"
            >
              <div
                className={`w-14 h-14 ${item.color} ${item.shadow} rounded-[1.4rem] flex items-center justify-center mb-5 shadow-lg transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3`}
              >
                <item.icon size={24} className="text-white" strokeWidth={2.5} />
              </div>

              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.25em] mb-2">
                {item.label}
              </span>
              <span className="text-4xl font-black text-slate-800 tracking-tightest">
                {item.val}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* LOGS & QUEUE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-6 items-stretch">
        {/* CHECK-IN LOG */}
        <div className="lg:col-span-8 bg-white rounded-[2.5rem] border border-white p-8 shadow-[0_4px_25px_rgba(0,0,0,0.02)] relative">
          <div className="flex justify-between items-center mb-10">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-600 rounded-2xl shadow-lg shadow-blue-100">
                <Layers size={20} className="text-white" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-[16px] uppercase tracking-wider leading-none">
                  Today&apos;s Clock In
                </h3>
                <p className="text-[11px] text-slate-400 font-bold uppercase mt-1 tracking-widest">
                  Live Pulse
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3 max-h-[280px] overflow-y-auto scrollbar-hide px-1 relative">
            <div className="absolute left-[27px] top-0 bottom-0 w-[1px] bg-slate-100 z-0" />

            {checkInTimeline.map((log, idx) => (
              <div
                key={idx}
                className="relative z-10 flex items-center justify-between p-4 bg-white border border-slate-50 rounded-[1.8rem] hover:shadow-xl hover:shadow-slate-200/40 hover:border-blue-100 transition-all group cursor-default"
              >
                <div className="flex items-center gap-5">
                  <div className="relative">
                    <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-xs font-bold text-slate-400 border border-slate-100 uppercase group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 transition-all duration-300">
                      {getInitials(log.name)}
                    </div>
                    <div
                      className={`absolute -right-1 -top-1 w-6 h-6 rounded-lg flex items-center justify-center border-2 border-white shadow-sm transition-transform group-hover:scale-110 ${
                        log.status === "Present" || log.status === "On Time"
                          ? "bg-emerald-500"
                          : "bg-orange-500"
                      }`}
                    >
                      {log.status === "Present" || log.status === "On Time" ? (
                        <CheckCircle2 size={12} className="text-white" />
                      ) : (
                        <Clock size={12} className="text-white" />
                      )}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[14px] font-bold text-slate-800 uppercase tracking-tight">
                      {log.name}
                    </h4>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                        {log.role || "Staff"}
                      </p>
                      <span className="w-1 h-1 bg-slate-200 rounded-full" />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-10">
                  <div className="text-right">
                    <p className="text-[14px] font-bold text-slate-700 tabular-nums">
                      {log.time}
                    </p>
                    <p className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">
                      Entry Time
                    </p>
                  </div>
                  <div
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-extrabold uppercase tracking-widest transition-colors ${
                      log.status === "Present" || log.status === "On Time"
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-orange-50 text-orange-600"
                    }`}
                  >
                    {log.status === "Present" || log.status === "On Time" ? (
                      <UserCheck size={14} />
                    ) : (
                      <Timer size={14} />
                    )}
                    <span>{log.status}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* QUEUE CARD */}
        <div className="lg:col-span-4 bg-white/80 backdrop-blur-md rounded-[2.5rem] border border-white p-8 shadow-[0_8px_30px_rgba(0,0,0,0.02)] flex flex-col relative overflow-hidden">
          <div className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-200 ring-4 ring-indigo-50">
                <Clock size={20} className="text-white" strokeWidth={2.5} />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-[15px] uppercase tracking-[0.15em] leading-none">
                  Regularization
                </h3>
                <p className="text-[9px] text-slate-400 font-bold uppercase mt-1.5 tracking-widest">
                  Pending Review
                </p>
              </div>
            </div>
            <span className="px-3 py-1.5 bg-blue-600/10 text-blue-600 rounded-xl text-[9px] font-black tracking-[0.2em] uppercase border border-blue-100">
              {pendingRequests.length} Action
            </span>
          </div>

          <div className="space-y-5 overflow-y-auto scrollbar-hide flex-1 max-h-[300px] pr-1">
            {pendingRequests.map((req) => (
              <div
                key={req.id}
                className="group relative p-6 bg-white border border-slate-100 rounded-[2.2rem] hover:shadow-[0_20px_40px_rgba(0,0,0,0.04)] hover:border-blue-200 transition-all duration-500"
              >
                <div className="flex items-center gap-4 mb-5">
                  <div className="w-12 h-12 rounded-[1.2rem] bg-slate-50 border border-slate-100 flex items-center justify-center text-[13px] font-black text-slate-700 shadow-sm transition-all duration-500 group-hover:scale-110 group-hover:bg-white group-hover:shadow-md group-hover:border-blue-400">
                    {getInitials(req.name)}
                  </div>
                  <div className="truncate">
                    <p className="text-[14px] font-black text-slate-800 uppercase tracking-tight truncate leading-none">
                      {req.name}
                    </p>
                    <div className="flex items-center gap-1.5 mt-2">
                      <Calendar size={11} className="text-blue-400" />
                      <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest">
                        {req.date}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mb-6 px-4 py-3 bg-slate-50/80 rounded-2xl border border-slate-50 group-hover:bg-blue-50/50 group-hover:border-blue-100/50 transition-all duration-300">
                  <p className="text-[10px] font-bold text-slate-500 group-hover:text-blue-600 uppercase tracking-widest leading-relaxed">
                    {req.details}
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() =>
                      handleRequestStatus(req.id, "Approved", req.userId)
                    }
                    className="flex-[1.5] py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-[1.2rem] font-bold text-[9px] uppercase tracking-[0.2em] transition-all duration-300 shadow-lg shadow-blue-100"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() =>
                      handleRequestStatus(req.id, "Rejected", req.userId)
                    }
                    className="flex-1 py-3.5 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-[1.2rem] font-bold text-[9px] uppercase tracking-[0.2em] transition-all duration-300 border border-slate-100 hover:border-rose-100"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* MASTER ATTENDANCE GRID */}
      <div className="bg-white rounded-[2.5rem] border border-white shadow-[0_10px_40px_rgba(0,0,0,0.03)] overflow-hidden w-full relative">
        {/* Matrix Loader overlay */}
        {isMatrixLoading && (
          <div className="absolute inset-0 bg-white/40 backdrop-blur-[1px] z-50 flex items-center justify-center">
            <RefreshCw className="animate-spin text-blue-600" size={32} />
          </div>
        )}

        <div className="p-8 pb-4 flex flex-col xl:flex-row gap-6 items-center justify-between">
          <div className="flex flex-col md:flex-row items-center gap-6 w-full xl:w-auto">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-100 ring-4 ring-indigo-50">
                <Calendar size={20} className="text-white" strokeWidth={2.5} />
              </div>
              <div>
                <h2 className="font-black text-slate-800 text-[16px] uppercase tracking-tight whitespace-nowrap">
                  Attendance Matrix
                </h2>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-1">
                  Monthly Insights
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="bg-slate-50/80 backdrop-blur-sm p-1.5 rounded-[1.3rem] border border-slate-100 shadow-inner flex overflow-x-auto scrollbar-hide">
                {months.map((m) => (
                  <button
                    key={m}
                    onClick={() => setSelectedMonth(m)}
                    className={`px-4 py-2 rounded-[0.9rem] text-[10px] font-black uppercase tracking-widest flex-shrink-0 transition-all duration-300 ${
                      selectedMonth === m
                        ? "bg-white text-blue-600 shadow-md ring-1 ring-slate-100"
                        : "text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="relative flex-shrink-0 group">
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="appearance-none bg-slate-50 pl-4 pr-10 py-2.5 rounded-[1rem] text-[10px] font-black uppercase tracking-widest text-slate-700 border border-slate-100 shadow-inner outline-none cursor-pointer hover:bg-white hover:border-blue-200 transition-all"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 group-hover:text-blue-500 transition-colors pointer-events-none"
                  size={14}
                  strokeWidth={3}
                />
              </div>
            </div>
          </div>

          <div className="relative w-full xl:w-80 group">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors"
              size={18}
              strokeWidth={2.5}
            />
            <input
              type="text"
              placeholder="SEARCH MEMBER..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-6 py-3.5 bg-slate-50 border border-slate-100 rounded-[1.2rem] text-[11px] font-bold text-slate-800 uppercase tracking-widest outline-none focus:ring-4 focus:ring-blue-50 focus:bg-white focus:border-blue-200 transition-all shadow-inner"
            />
          </div>
        </div>

        <div className="w-full mt-4 overflow-x-auto scrollbar-hide min-h-[300px]">
          <table className="w-full min-w-[1200px] table-fixed text-left border-separate border-spacing-0">
            <thead>
              <tr className="bg-slate-50/40">
                <th className="w-[180px] p-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-slate-100 sticky left-0 bg-slate-50 z-10">
                  Employees
                </th>
                {days.map((d) => (
                  <th
                    key={d}
                    className="w-[35px] py-4 text-center text-[10px] font-black text-slate-400 border-b border-slate-100 uppercase tracking-tighter"
                  >
                    {d.toString().padStart(2, "0")}
                  </th>
                ))}
                <th className="w-[80px] p-5 text-center text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-slate-100">
                  LV
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredEmployees.map((emp) => (
                <tr
                  key={emp._id}
                  className="group hover:bg-blue-50/30 transition-all duration-300"
                >
                  <td className="p-5 border-b border-slate-50 sticky left-0 bg-white group-hover:bg-[#F5F8FF] z-10 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 flex-shrink-0 flex items-center justify-center text-[10px] font-black text-slate-500 border border-slate-200 group-hover:border-blue-300 group-hover:text-blue-600 transition-all">
                        {getInitials(emp.name)}
                      </div>
                      <div className="truncate">
                        <p className="text-[12px] font-black text-slate-800 uppercase tracking-tight leading-none mb-1">
                          {emp.name}
                        </p>
                        <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest">
                          {emp.jd}
                        </p>
                      </div>
                    </div>
                  </td>
                  {days.map((d) => {
                    const status = emp.attendance[d.toString()];
                    return (
                      <td key={d} className="py-4 border-b border-slate-50">
                        <div className="flex justify-center transition-all duration-300 group-hover:scale-110">
                          {status === "P" && (
                            <CheckCircle2
                              size={16}
                              className="text-blue-600 drop-shadow-sm"
                              strokeWidth={2.5}
                            />
                          )}
                          {status === "A" && (
                            <XCircle
                              size={16}
                              className="text-rose-500 drop-shadow-sm"
                              strokeWidth={2.5}
                            />
                          )}
                          {status === "L" && (
                            <Coffee
                              size={15}
                              className="text-indigo-500"
                              strokeWidth={2.5}
                            />
                          )}
                          {status === "HD" && (
                            <Timer
                              size={15}
                              className="text-amber-500"
                              strokeWidth={2.5}
                            />
                          )}
                          {status === "Late" && (
                            <Clock
                              size={15}
                              className="text-orange-500"
                              strokeWidth={2.5}
                            />
                          )}
                          {status === "H" && (
                            <Sun
                              size={15}
                              className="text-emerald-500"
                              strokeWidth={2.5}
                            />
                          )}
                          {!status && (
                            <div className="w-1.5 h-1.5 bg-slate-100 rounded-full" />
                          )}
                        </div>
                      </td>
                    );
                  })}
                  <td className="p-5 text-center border-b border-slate-50">
                    <span className="text-[10px] font-black text-slate-700 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200 group-hover:bg-white group-hover:border-blue-200 transition-all">
                      {emp.leave.toString().padStart(2, "0")}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-8 bg-slate-50/50 border-t border-slate-100 flex flex-wrap gap-x-10 gap-y-4 items-center justify-center lg:justify-start">
          {[
            { icon: CheckCircle2, lbl: "Present", color: "text-blue-600" },
            { icon: XCircle, lbl: "Absent", color: "text-rose-500" },
            { icon: Coffee, lbl: "Leave", color: "text-indigo-500" },
            { icon: Timer, lbl: "Half Day", color: "text-amber-500" },
            { icon: Clock, lbl: "Late", color: "text-orange-500" },
            { icon: Sun, lbl: "Holiday", color: "text-emerald-500" },
          ].map((item) => (
            <div
              key={item.lbl}
              className="flex items-center gap-2.5 group cursor-default"
            >
              <item.icon
                size={14}
                className={`${item.color} transition-transform group-hover:scale-125`}
                strokeWidth={2.5}
              />
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                {item.lbl}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}