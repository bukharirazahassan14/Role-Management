"use client";

import React, { useState, useEffect, useCallback } from "react";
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
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Info,
  X,
  Palmtree,
  User,
} from "lucide-react";

// ===============================================
// 1. CONFIGURATION & CONSTANTS
// ===============================================

const statusColors = {
  pending: {
    badgeBg: "bg-amber-50",
    badgeBorder: "border-amber-100",
    badgeText: "text-amber-600",
  },
  approved: {
    badgeBg: "bg-emerald-50",
    badgeBorder: "border-emerald-100",
    badgeText: "text-emerald-600",
  },
  rejected: {
    badgeBg: "bg-rose-50",
    badgeBorder: "border-rose-100",
    badgeText: "text-rose-600",
  },
};

const monthsMap = {
  Jan: 1,
  Feb: 2,
  Mar: 3,
  Apr: 4,
  May: 5,
  Jun: 6,
  Jul: 7,
  Aug: 8,
  Sep: 9,
  Oct: 10,
  Nov: 11,
  Dec: 12,
};

export default function AttendanceDashboard() {
  // ===============================================
  // 2. DASHBOARD GENERAL STATES
  // ===============================================
  const [searchQuery, setSearchQuery] = useState("");
  const [absentEmployees, setAbsentEmployees] = useState([]);
  const [stats, setStats] = useState({ Presents: 0, Late: 0, Absents: 0 });
  const [checkInTimeline, setCheckInTimeline] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [monthlyData, setMonthlyData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMatrixLoading, setIsMatrixLoading] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "" });
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 5;

  // ✅ BINDING DATA: API State
  const [vacationData, setVacationData] = useState([]);

  // ===============================================
  // 3. VACATION & CALENDAR SYSTEM
  // ===============================================

  const currentYear = new Date().getFullYear();
  const months = Object.keys(monthsMap);
  const currentMonthIndex = new Date().getMonth();
  const defaultMonthName = months[currentMonthIndex];

  const years = Array.from({ length: 11 }, (_, i) => currentYear - i);
  const days = Array.from({ length: 31 }, (_, i) => i + 1);

  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(defaultMonthName);
  const [vacationYear, setVacationYear] = useState(currentYear);
  const [vacationMonth, setVacationMonth] = useState(defaultMonthName);

  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // ✅ API FETCH FUNCTION
  const loadMonthlyLeaves = useCallback(async () => {
    setIsLoading(true);
    try {
      const monthNum = monthsMap[vacationMonth];
      const res = await fetch(
        `/api/monthly-leaves?year=${vacationYear}&month=${monthNum}`,
      );
      const result = await res.json();

      if (result.success) {
        setVacationData(result.data);
      } else {
        setVacationData([]);
      }
    } catch (error) {
      console.error("Fetch Error:", error);
      setVacationData([]);
    } finally {
      setIsLoading(false);
    }
  }, [vacationYear, vacationMonth]);

  // Load data on start and when filters change
  useEffect(() => {
    loadMonthlyLeaves();
  }, [loadMonthlyLeaves]);

  useEffect(() => {
    if (selectedUser?.from) {
      const d = new Date(selectedUser.from);
      setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    }
  }, [selectedUser]);

  const openCalendar = (user) => {
    setSelectedUser(user);
    setShowCalendar(true);
  };

  const normalize = (date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate());

  const generateCalendar = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startIndex = firstDay.getDay();
    const totalDays = lastDay.getDate();
    const daysArr = [];

    for (let i = 0; i < startIndex; i++) daysArr.push(null);
    for (let d = 1; d <= totalDays; d++) daysArr.push(new Date(year, month, d));
    return daysArr;
  };

  const calendarDays = generateCalendar(currentMonth);

  const modalStatusColors = {
    pending: {
      solid: "bg-amber-500 text-white",
      light: "bg-amber-100 text-amber-700",
      badgeBg: "bg-amber-50",
      badgeBorder: "border-amber-100",
      badgeText: "text-amber-600",
    },
    approved: {
      solid: "bg-green-600 text-white",
      light: "bg-green-100 text-green-700",
      badgeBg: "bg-green-50",
      badgeBorder: "border-green-100",
      badgeText: "text-green-600",
    },
    rejected: {
      solid: "bg-rose-600 text-white",
      light: "bg-rose-100 text-rose-700",
      badgeBg: "bg-rose-50",
      badgeBorder: "border-rose-100",
      badgeText: "text-rose-600",
    },
  };

  const colors = modalStatusColors[selectedUser?.status || "pending"];
  const startDate = selectedUser?.from ? new Date(selectedUser.from) : null;
  const endDate = selectedUser?.to ? new Date(selectedUser.to) : null;

  const isStart = (day) =>
    day &&
    startDate &&
    normalize(day).getTime() === normalize(startDate).getTime();

  const isEnd = (day) =>
    day && endDate && normalize(day).getTime() === normalize(endDate).getTime();

  const isBetween = (day) => {
    if (!day || !startDate || !endDate) return false;
    const current = normalize(day).getTime();
    const start = normalize(startDate).getTime();
    const end = normalize(endDate).getTime();
    return current > start && current < end;
  };

  const isActionDisabled =
    selectedUser?.status === "approved" || selectedUser?.status === "rejected";

  // ===============================================
  // APPROVE LEAVE FUNCTION
  // ===============================================
  const approveLeave = async () => {
    if (!selectedUser) return;

    try {
      const res = await fetch("/api/monthly-leaves/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: selectedUser.id,
          employeeId: selectedUser.userId,
          leavePolicyId: selectedUser.leavePolicyId,
          duration: selectedUser.duration,
          action: "approve",
          remarks: "Leave Approved",
        }),
      });

      const result = await res.json();

      if (result.success) {
        setToast({ message: "Leave approved successfully", type: "success" });
        setShowCalendar(false);
        loadMonthlyLeaves(); // reload data
      } else {
        setToast({ message: result.error || "Approval failed", type: "error" });
      }
    } catch (error) {
      console.error("Approve Error:", error);
      setToast({
        message: "Server error while approving leave",
        type: "error",
      });
    }
  };

  const rejectLeave = async () => {
    if (!selectedUser) return;

    try {
      const res = await fetch("/api/monthly-leaves/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: selectedUser.id,
          employeeId: selectedUser.userId,
          leavePolicyId: selectedUser.leavePolicyId,
          action: "reject",
          remarks: "Leave Rejected",
        }),
      });

      const result = await res.json();

      if (result.success) {
        setToast({ message: "Leave rejected successfully", type: "success" });
        setShowCalendar(false);
        loadMonthlyLeaves(); // reload data
      } else {
        setToast({
          message: result.error || "Rejection failed",
          type: "error",
        });
      }
    } catch (error) {
      console.error("Reject Error:", error);
      setToast({
        message: "Server error while rejecting leave",
        type: "error",
      });
    }
  };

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

  useEffect(() => {
    const fetchMonthlyMatrix = async () => {
      setIsMatrixLoading(true);
      try {
        const res = await fetch("/api/dashboardAttendance/monthlyinsights", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            year: selectedYear,
            month: monthsMap[selectedMonth],
          }),
        });
        const data = await res.json();
        if (Array.isArray(data)) {
          setMonthlyData(data);
          setCurrentPage(1); // Reset to page 1 on new data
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
          body: JSON.stringify({ requestId, status, userId }),
        },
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

  // ✅ Search & Pagination Logic
  const filteredEmployees = monthlyData.filter((emp) =>
    emp.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const indexOfLastRecord = currentPage * recordsPerPage;
  const indexOfFirstRecord = indexOfLastRecord - recordsPerPage;
  const currentRecords = filteredEmployees.slice(
    indexOfFirstRecord,
    indexOfLastRecord,
  );
  const totalPages = Math.ceil(filteredEmployees.length / recordsPerPage);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  return (
    <div className="w-full min-h-screen bg-[#F9FAFB] p-4 md:p-6 font-sans antialiased text-slate-900 overflow-x-hidden cursor-default select-none">
      <style jsx global>{`
        .scrollbar-hide::-webkit-scrollbar { display: none !important; }
        .scrollbar-hide { -ms-overflow-style: none !important; scrollbar-width: none !important; }
        .modern-shadow { shadow-sm shadow-slate-200/50; }
      `}</style>

      {toast.message && (
        <div
          className={`fixed top-6 right-6 px-6 py-4 rounded-xl text-white font-bold z-50 transition-all duration-300 ${toast.type === "success" ? "bg-emerald-500" : "bg-rose-500"}`}
        >
          {toast.message}
        </div>
      )}

      {/* TOP ROW: TICKER + STATS */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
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
        <div className="lg:col-span-8 bg-white rounded-[2.5rem] border border-white p-8 shadow-[0_4px_25px_rgba(0,0,0,0.02)] relative">
          <div className="flex justify-between items-center mb-10">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-600 rounded-2xl shadow-lg shadow-blue-100">
                <Layers size={20} className="text-white" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-[16px] uppercase tracking-wider leading-none">
                  Today&apos;s Check In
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
                      className={`absolute -right-1 -top-1 w-6 h-6 rounded-lg flex items-center justify-center border-2 border-white shadow-sm transition-transform group-hover:scale-110 ${log.status === "Present" || log.status === "On Time" ? "bg-emerald-500" : "bg-orange-500"}`}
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
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-extrabold uppercase tracking-widest transition-colors ${log.status === "Present" || log.status === "On Time" ? "bg-emerald-50 text-emerald-600" : "bg-orange-50 text-orange-600"}`}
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
                      handleRequestStatus(req.id, "approved", req.userId)
                    }
                    className="flex-[1.5] py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-[1.2rem] font-bold text-[9px] uppercase tracking-[0.2em] transition-all duration-300 shadow-lg shadow-blue-100"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() =>
                      handleRequestStatus(req.id, "rejected", req.userId)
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
                    className={`cursor-pointer px-4 py-2 rounded-[0.9rem] text-[10px] font-black uppercase tracking-widest flex-shrink-0 transition-all duration-300 ${selectedMonth === m ? "bg-white text-blue-600 shadow-md ring-1 ring-slate-100" : "text-slate-400 hover:text-slate-600"}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div className="relative flex-shrink-0 group">
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="cursor-pointer appearance-none bg-slate-50 pl-4 pr-10 py-2.5 rounded-[1rem] text-[10px] font-black uppercase tracking-widest text-slate-700 border border-slate-100 shadow-inner outline-none cursor-pointer hover:bg-white hover:border-blue-200 transition-all"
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

        {/* ✅ Legend TOP */}
        <div className="px-8 py-4 bg-slate-50/30 border-y border-slate-100 flex flex-wrap gap-x-8 gap-y-3 items-center">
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
              className="flex items-center gap-2 group cursor-default"
            >
              <item.icon
                size={13}
                className={`${item.color} transition-transform group-hover:scale-125`}
                strokeWidth={2.5}
              />
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                {item.lbl}
              </span>
            </div>
          ))}
        </div>

        <div className="w-full overflow-x-auto scrollbar-hide min-h-[300px]">
          <table className="w-full min-w-[1200px] table-fixed text-left border-separate border-spacing-0">
            <thead>
              <tr className="bg-slate-50/40">
                {/* Increased width to 220px to prevent cutting */}
                <th className="w-[220px] p-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-slate-100 sticky left-0 bg-slate-50 z-10">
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
              {currentRecords.map((emp) => (
                <tr
                  key={emp._id}
                  className="group hover:bg-blue-50/30 transition-all duration-300"
                >
                  <td className="p-5 border-b border-slate-50 sticky left-0 bg-white group-hover:bg-[#F5F8FF] z-10 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 flex-shrink-0 flex items-center justify-center text-[10px] font-black text-slate-500 border border-slate-200 group-hover:border-blue-300 group-hover:text-blue-600 transition-all">
                        {getInitials(emp.name)}
                      </div>
                      {/* Removed 'truncate' and added whitespace-normal to prevent cutting */}
                      <div className="flex flex-col min-w-0">
                        <p className="text-[12px] font-black text-slate-800 uppercase tracking-tight leading-none mb-1 whitespace-normal break-words">
                          {emp.name}
                        </p>
                        <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest truncate">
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

        {/* ✅ Pagination Control */}
        <div className="p-6 bg-white border-t border-slate-100 flex items-center justify-between">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            Showing{" "}
            <span className="text-slate-700">{indexOfFirstRecord + 1}</span> to{" "}
            <span className="text-slate-700">
              {Math.min(indexOfLastRecord, filteredEmployees.length)}
            </span>{" "}
            of{" "}
            <span className="text-slate-700">{filteredEmployees.length}</span>{" "}
            Members
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => paginate(currentPage - 1)}
              disabled={currentPage === 1}
              className={`p-2 rounded-xl border transition-all ${currentPage === 1 ? "text-slate-300 border-slate-50" : "text-blue-600 border-slate-200 hover:bg-blue-50"}`}
            >
              <ChevronLeft size={18} />
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (number) => (
                  <button
                    key={number}
                    onClick={() => paginate(number)}
                    className={`w-8 h-8 rounded-xl text-[10px] font-black transition-all ${currentPage === number ? "bg-blue-600 text-white shadow-lg shadow-blue-100" : "text-slate-400 hover:bg-slate-50"}`}
                  >
                    {number}
                  </button>
                ),
              )}
            </div>
            <button
              onClick={() => paginate(currentPage + 1)}
              disabled={currentPage === totalPages}
              className={`p-2 rounded-xl border transition-all ${currentPage === totalPages ? "text-slate-300 border-slate-50" : "text-blue-600 border-slate-200 hover:bg-blue-50"}`}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* ✅ Vacation Control */}
      <div className="w-full mt-6 bg-gradient-to-br from-slate-50 to-slate-100/60 font-sans">
        <div className="w-full bg-white/90 backdrop-blur-xl rounded-[2.5rem] border border-slate-200 shadow-[0_20px_60px_rgba(0,0,0,0.06)] overflow-hidden relative">
          {/* Subtle Background Glow */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50/40 via-transparent to-indigo-50/30 pointer-events-none" />

          {/* Header */}
          <div className="relative p-8 pb-6 flex flex-col xl:flex-row gap-6 items-center justify-between">
            <div className="flex flex-col md:flex-row items-center gap-6 w-full xl:w-auto">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200">
                  <Palmtree
                    size={20}
                    className="text-white"
                    strokeWidth={2.5}
                  />
                </div>
                <div>
                  <h2 className="font-bold text-slate-800 text-lg tracking-tight">
                    Vacations
                  </h2>
                  <p className="text-xs text-slate-400 font-semibold tracking-wide mt-1">
                    Upcoming Team Off
                  </p>
                </div>
              </div>

              {/* Filters */}
              <div className="flex items-center gap-3 w-full md:w-auto">
                <div className="bg-slate-100/70 backdrop-blur-sm p-1.5 rounded-2xl border border-slate-200 flex overflow-x-auto scrollbar-hide">
                  {months.map((m) => (
                    <button
                      key={m}
                      onClick={() => setVacationMonth(m)}
                      className={`cursor-pointer px-4 py-2 rounded-xl text-xs font-semibold tracking-wide flex-shrink-0 transition-all duration-300 ${
                        vacationMonth === m
                          ? "bg-white text-blue-600 shadow-md"
                          : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <div className="relative flex-shrink-0">
                  <select
                    value={vacationYear}
                    onChange={(e) => setVacationYear(Number(e.target.value))}
                    className="cursor-pointer appearance-none bg-slate-100 pl-4 pr-10 py-2.5 rounded-xl text-xs font-semibold text-slate-700 border border-slate-200 outline-none hover:bg-white focus:ring-2 focus:ring-blue-100 transition-all"
                  >
                    {years.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    size={14}
                    strokeWidth={3}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ===== CARD GRID OR EMPTY STATE ===== */}
          <div className="relative px-6 pb-12">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-24">
                <RefreshCw
                  className="animate-spin text-blue-600 mb-2"
                  size={32}
                />
                <p className="text-sm text-slate-400">Loading requests...</p>
              </div>
            ) : vacationData.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                {vacationData.map((row) => {
                  const initials = row.name
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase();

                  const glow =
                    row.status === "approved"
                      ? "from-emerald-400/40"
                      : row.status === "rejected"
                        ? "from-rose-400/40"
                        : "from-amber-400/40";

                  const badgeColor =
                    row.status === "approved"
                      ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                      : row.status === "rejected"
                        ? "bg-rose-50 text-rose-600 border-rose-200"
                        : "bg-amber-50 text-amber-600 border-amber-200";

                  return (
                    <div key={row.id} className="relative group">
                      {/* Dynamic Glow */}
                      <div
                        className={`absolute -inset-0.5 bg-gradient-to-br ${glow} via-transparent to-transparent rounded-3xl blur-xl opacity-70 group-hover:opacity-100 transition duration-500`}
                      />

                      {/* Card */}
                      <div className="relative bg-white/95 backdrop-blur-xl rounded-3xl border border-slate-200 shadow-xl p-6 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1">
                        <div className="flex items-center justify-between mb-6">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white font-semibold text-sm shadow-md">
                              {initials}
                            </div>
                            <div>
                              <h3 className="text-sm font-bold text-slate-800 tracking-tight">
                                {row.name}
                              </h3>
                              <p className="text-xs text-slate-400 mt-1">
                                {row.jd}
                              </p>
                            </div>
                          </div>
                          <div
                            className={`px-3 py-1.5 rounded-full border text-xs font-semibold ${badgeColor}`}
                          >
                            {row.status}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mb-6">
                          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                            <p className="text-xs text-slate-400 mb-1">From</p>
                            <p className="text-sm font-semibold text-slate-700">
                              {row.from}
                            </p>
                          </div>
                          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                            <p className="text-xs text-slate-400 mb-1">To</p>
                            <p className="text-sm font-semibold text-slate-700">
                              {row.to}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between mt-auto">
                          <div>
                            <p className="text-xs text-slate-400">Duration</p>
                            <p className="text-sm font-semibold text-blue-600 mt-1">
                              {row.duration}{" "}
                              {row.duration === 1 ? "day" : "days"}
                            </p>
                          </div>
                          <button
                            onClick={() => openCalendar(row)}
                            className="flex items-center justify-center w-11 h-11 rounded-2xl bg-slate-100 border border-slate-200 text-slate-600 transition-all duration-300 hover:bg-blue-600 hover:text-white hover:scale-105 shadow-sm cursor-pointer"
                          >
                            <Info size={18} strokeWidth={2.5} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-24">
                <Palmtree size={60} className="text-slate-200 mb-4" />
                <h3 className="text-xl font-bold text-slate-800">
                  No Requests Found
                </h3>
                <p className="text-sm text-slate-400 mt-2">
                  There are no vacation requests scheduled for this period.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ===== TIME OFF REQUEST MODAL ===== */}
        {showCalendar && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <div className="w-full max-w-4xl bg-white rounded-[32px] shadow-2xl border border-slate-200 overflow-hidden">
              <div className="flex items-center justify-between px-8 py-6 border-b border-slate-100">
                <h2 className="text-xl font-semibold text-slate-800">
                  Time Off Request
                </h2>
                <button
                  onClick={() => setShowCalendar(false)}
                  className="p-2 hover:bg-slate-100 rounded-full transition cursor-pointer"
                >
                  <X size={20} className="text-slate-500" />
                </button>
              </div>

              <div className="p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="bg-slate-50 rounded-3xl border border-slate-200 p-6 space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white font-semibold">
                      {selectedUser?.name
                        ?.split(" ")
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        {selectedUser?.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {selectedUser?.jd}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4 text-sm">
                    <div>
                      <p className="text-xs text-slate-400 mb-1">Requested</p>
                      <p className="font-semibold text-slate-700">
                        {selectedUser?.from} - {selectedUser?.to}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 mb-1">Applied At</p>
                      <p className="font-semibold text-slate-700">
                        {selectedUser?.appliedAt}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 mb-1">
                        Remaining Balance
                      </p>
                      <p className="font-semibold text-slate-700">
                        {selectedUser
                          ? `${selectedUser.remainingBalance} ${selectedUser.remainingBalance === 1 ? "day" : "days"}`
                          : "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 mb-1">Reason</p>
                      <p className="font-semibold text-slate-700">
                        {selectedUser?.leaveType}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-6">
                    <p className="text-sm font-semibold text-slate-800">
                      {currentMonth.toLocaleString("default", {
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() =>
                          setCurrentMonth(
                            new Date(
                              currentMonth.getFullYear(),
                              currentMonth.getMonth() - 1,
                              1,
                            ),
                          )
                        }
                        className="p-2 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                      >
                        <ChevronLeft size={18} />
                      </button>
                      <button
                        onClick={() =>
                          setCurrentMonth(
                            new Date(
                              currentMonth.getFullYear(),
                              currentMonth.getMonth() + 1,
                              1,
                            ),
                          )
                        }
                        className="p-2 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                      >
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 text-center text-xs text-slate-400 mb-4">
                    {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                      <div key={d}>{d}</div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 text-center text-sm">
                    {calendarDays.map((day, index) => {
                      // ✅ VITAL FIX: Safeguard 'colors' against undefined status
                      const activeColors =
                        modalStatusColors[selectedUser?.status] ||
                        modalStatusColors.pending;

                      return (
                        <div
                          key={index}
                          className="h-12 flex items-center justify-center"
                        >
                          {day ? (
                            <div
                              className={`w-10 h-10 flex items-center justify-center transition-all duration-200 ${
                                isStart(day)
                                  ? `${activeColors.solid} rounded-full shadow-md`
                                  : isEnd(day)
                                    ? `${activeColors.solid} rounded-full shadow-md`
                                    : isBetween(day)
                                      ? `${activeColors.light} w-full h-10`
                                      : "text-slate-600 hover:bg-slate-100 rounded-full"
                              }`}
                            >
                              {day.getDate()}
                            </div>
                          ) : (
                            <div className="w-10 h-10" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="px-8 pb-6">
                <p className="text-xs text-slate-400 mb-2">Description</p>
                <div className="bg-amber-50 border border-amber-200 text-sm text-slate-700 p-4 rounded-2xl">
                  {selectedUser?.reason || "Please approve my leave request."}
                </div>
              </div>

              <div className="flex justify-end gap-4 px-8 pb-8">
                <button
                  onClick={approveLeave}
                  disabled={isActionDisabled}
                  className={`px-6 py-3 rounded-2xl font-semibold shadow-lg transition cursor-pointer
      ${
        isActionDisabled
          ? "bg-slate-300 text-slate-500 shadow-none cursor-not-allowed"
          : "bg-blue-600 text-white shadow-blue-200 hover:bg-blue-700"
      }`}
                >
                  ✓ Approve
                </button>

                <button
                  onClick={rejectLeave}
                  disabled={isActionDisabled}
                  className={`px-6 py-3 rounded-2xl font-semibold shadow-lg transition cursor-pointer
      ${
        isActionDisabled
          ? "bg-slate-300 text-slate-500 shadow-none cursor-not-allowed"
          : "bg-rose-500 text-white shadow-rose-200 hover:bg-rose-600"
      }`}
                >
                  ✕ Reject
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
