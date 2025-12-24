"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  CheckCircle2,
  XCircle,
  Users,
  AlertTriangle,
  Clock,
  TrendingUp,
  Search,
  Check,
  X,
  Pencil,
  ChevronDown,
  RefreshCw,
  Save,
  ArrowRight,
  Bell,
  Timer,
  Plane,
  Zap,
  LogOut,
  Fingerprint,
} from "lucide-react";

export default function AdminTimeSheet() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [attendanceData, setAttendanceData] = useState([]);
  const [regularizationRequests, setRegularizationRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [stats, setStats] = useState({
    present: 0,
    absent: 0,
    halfDay: 0,
    late: 0,
    employees: 0,
  });

  // ✅ Modern Toast State
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  // ✅ Toast Trigger Function
  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(
      () => setToast({ show: false, message: "", type: "success" }),
      3000
    );
  };

  const formatTimeString = (timeStr) => {
    if (!timeStr || typeof timeStr !== "string" || !timeStr.includes(":"))
      return "--:--";
    const [hours, minutes] = timeStr.split(":");
    let h = parseInt(hours, 10);
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h.toString().padStart(2, "0")}:${minutes} ${ampm}`;
  };

  const formatSmartTime = (totalMinutes) => {
    if (!totalMinutes || totalMinutes <= 0) return "0 mins";
    if (totalMinutes < 60) return `${Math.round(totalMinutes)} mins`;
    const hrs = totalMinutes / 60;
    return `${hrs.toFixed(1)} hrs`;
  };

  const fetchAdminData = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/attendance/admin-all`);
      const data = await response.json();

      if (response.ok) {
        const formattedHistory = data.history.map((item) => {
          const fullName = `${item.user?.firstName || ""} ${
            item.user?.lastName || ""
          }`.trim();
          return {
            id: item._id,
            name: fullName || "Employee",
            dept: item.user?.jd || "Staff",
            date: new Date(item.date).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            }),
            in: item.checkIn
              ? new Date(item.checkIn).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })
              : "-",
            out: item.checkOut
              ? new Date(item.checkOut).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })
              : "-",
            hrs: formatSmartTime(item.totalHours),
            status: item.status || "Present",
            type: (item.status || "present").toLowerCase().replace(/\s/g, ""),
            initial: (fullName || "E")
              .split(" ")
              .map((n) => n[0])
              .join("")
              .toUpperCase(),
            color: "bg-indigo-500",
          };
        });

        setAttendanceData(formattedHistory);
        setRegularizationRequests(data.regularization || []);

        setStats({
          present: formattedHistory.filter((h) => h.type === "present").length,
          absent: formattedHistory.filter((h) => h.type === "absent").length,
          halfDay: formattedHistory.filter((h) => h.type === "halfday").length,
          late: formattedHistory.filter((h) => h.type === "late").length,
          employees: new Set(data.history.map((h) => h.userId)).size,
        });
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  // ✅ Recalculate Logic with Validation
  const calculateNewHours = (inStr, outStr) => {
    const parseTime = (str) => {
      const match = str.match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (!match) return null;
      let [_, hrs, mins, period] = match;
      hrs = parseInt(hrs);
      mins = parseInt(mins);
      if (period.toUpperCase() === "PM" && hrs !== 12) hrs += 12;
      if (period.toUpperCase() === "AM" && hrs === 12) hrs = 0;
      return hrs * 60 + mins;
    };

    const inMins = parseTime(inStr);
    const outMins = parseTime(outStr);

    if (inMins !== null && outMins !== null) {
      if (outMins < inMins) return "Invalid Time";
      return formatSmartTime(outMins - inMins);
    }
    return "0 mins";
  };

  const handleInputChange = (id, field, value) => {
    setAttendanceData((prev) =>
      prev.map((row) => {
        if (row.id === id) {
          const updatedRow = { ...row, [field]: value };
          if (field === "in" || field === "out") {
            updatedRow.hrs = calculateNewHours(updatedRow.in, updatedRow.out);
          }
          return updatedRow;
        }
        return row;
      })
    );
  };

  const saveRow = async (id) => {
    const row = attendanceData.find((r) => r.id === id);

    const extractMinutes = (hrsStr) => {
      if (hrsStr === "Invalid Time") return 0;
      if (hrsStr.includes("hrs")) return parseFloat(hrsStr) * 60;
      if (hrsStr.includes("mins")) return parseFloat(hrsStr);
      return 0;
    };

    try {
      const response = await fetch("/api/attendance/admin-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: row.id,
          inStr: row.in, // Changed from checkInStr
          outStr: row.out, // Changed from checkOutStr
          status: row.status,
          totalHours: extractMinutes(row.hrs),
        }),
      });

      if (response.ok) {
        setEditingId(null);
        showToast("Record updated in database");
        fetchAdminData();
      } else {
        showToast("Failed to save to database", "error");
      }
    } catch (error) {
      showToast("Network error", "error");
    }
  };

  const handleAction = async (id, status) => {
    try {
      const response = await fetch("/api/attendance/admin-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: id, status: status }),
      });

      const result = await response.json();

      if (response.ok) {
        fetchAdminData();
        showToast(
          `Request ${status} successfully`,
          status === "Rejected" ? "error" : "success"
        );
      } else {
        showToast(result.error || "Update failed", "error");
      }
    } catch (error) {
      showToast("An error occurred", "error");
    }
  };

  const filteredData = useMemo(() => {
    return attendanceData.filter((item) => {
      const matchesSearch = item.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchesStatus =
        statusFilter === "all" || item.type === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [searchTerm, statusFilter, attendanceData]);

  const pendingRegs = regularizationRequests.filter(
    (r) => r.status === "Pending"
  );

  return (
    <div className="relative space-y-10 antialiased max-w-[1600px] mx-auto p-2">
      {/* ✅ MODERN TOAST COMPONENT */}
      {toast.show && (
        <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-top-8 duration-300">
          <div
            className={`flex items-center gap-3 px-6 py-4 rounded-[24px] shadow-2xl border ${
              toast.type === "success"
                ? "bg-white border-emerald-100 text-emerald-600"
                : "bg-white border-rose-100 text-rose-600"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 size={20} />
            ) : (
              <AlertTriangle size={20} />
            )}
            <span className="text-[13px] font-bold tracking-tight">
              {toast.message}
            </span>
          </div>
        </div>
      )}

      {/* 1. STATS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6">
        {[
          // --- Original Statuses ---
          {
            label: "Present",
            val: stats.present,
            icon: CheckCircle2,
            color: "text-emerald-600",
            bg: "bg-emerald-50/60",
            border: "border-emerald-100",
          },
          {
            label: "Absent",
            val: stats.absent,
            icon: XCircle,
            color: "text-rose-600",
            bg: "bg-rose-50/60",
            border: "border-rose-100",
          },
          {
            label: "Half Days",
            val: stats.halfDay,
            icon: Clock,
            color: "text-amber-600",
            bg: "bg-amber-50/60",
            border: "border-amber-100",
          },
          {
            label: "Late",
            val: stats.late,
            icon: AlertTriangle,
            color: "text-orange-600",
            bg: "bg-orange-50/60",
            border: "border-orange-100",
          },

          {
            label: "Employees",
            val: stats.employees,
            icon: Users,
            color: "text-purple-600",
            bg: "bg-purple-50/60",
            border: "border-purple-100",
          },

          // --- Added Professional Statuses ---
          {
            label: "On Time",
            val: stats.onTime,
            icon: Timer,
            color: "text-cyan-600",
            bg: "bg-cyan-50/60",
            border: "border-cyan-100",
          },
          {
            label: "On Leave",
            val: stats.onLeave,
            icon: Plane,
            color: "text-blue-600",
            bg: "bg-blue-50/60",
            border: "border-blue-100",
          },
          {
            label: "Overtime",
            val: stats.overtime,
            icon: Zap,
            color: "text-yellow-600",
            bg: "bg-yellow-50/60",
            border: "border-yellow-100",
          },
          {
            label: "Early Leavers",
            val: stats.earlyExit,
            icon: LogOut,
            color: "text-pink-600",
            bg: "bg-pink-50/60",
            border: "border-pink-100",
          },
          {
            label: "Missed Out",
            val: stats.missedOut,
            icon: Fingerprint,
            color: "text-slate-500",
            bg: "bg-slate-50/60",
            border: "border-slate-200",
          },
          
        ].map((s, i) => (
          <div
            key={i}
            className={`flex flex-col items-center p-6 rounded-[28px] border-2 shadow-sm transition-all duration-300 hover:shadow-md ${s.bg} ${s.border}`}
          >
            <div
              className={`w-12 h-12 rounded-2xl bg-white flex items-center justify-center ${s.color} mb-4 shadow-sm`}
            >
              <s.icon size={20} strokeWidth={2.5} />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-slate-800 leading-none">
                {s.val || 0}
              </span>
              {s.suffix && (
                <span className="text-[10px] font-bold text-slate-500 uppercase">
                  {s.suffix}
                </span>
              )}
            </div>
            <p className="text-[10px] font-bold text-slate-500 mt-2 uppercase tracking-widest text-center">
              {s.label}
            </p>
          </div>
        ))}
      </div>

      {/* 2. REGULARIZATION SECTION */}
      {pendingRegs.length > 0 && (
        <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-8 px-1">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
              <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">
                Pending Regularization
              </h3>
            </div>
            <span className="px-4 py-1.5 bg-orange-50 text-orange-600 text-[10px] font-bold uppercase tracking-widest rounded-xl border border-orange-100">
              {pendingRegs.length} Request
            </span>
          </div>

          <div className="space-y-4">
            {pendingRegs.map((reg) => {
              const regName =
                `${reg.user?.firstName || ""} ${
                  reg.user?.lastName || ""
                }`.trim() || "Employee";
              const regInitial = regName
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase();
              return (
                <div
                  key={reg._id}
                  className="p-6 bg-indigo-50/40 rounded-[32px] border border-indigo-100 flex flex-col md:flex-row md:items-center justify-between gap-6 group"
                >
                  <div className="flex items-center gap-5">
                    <div className="w-14 h-14 bg-indigo-500 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-lg uppercase">
                      {regInitial}
                    </div>
                    <div>
                      <h6 className="text-[16px] font-bold text-slate-800 tracking-tight">
                        {regName}
                      </h6>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">
                          {new Date(reg.regularizationdate).toLocaleDateString(
                            "en-GB",
                            { day: "2-digit", month: "short" }
                          )}
                        </span>
                        <span className="w-1 h-1 rounded-full bg-slate-300" />
                        <span className="text-[10px] font-black text-indigo-600 uppercase tracking-tighter bg-indigo-100/50 px-2 py-0.5 rounded-md">
                          {reg.correctioncategory} Correction
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-3 text-slate-700 bg-white/60 w-fit px-3 py-1.5 rounded-xl border border-indigo-100/50">
                        <Clock size={12} className="text-indigo-400" />
                        <span className="text-[12px] font-black tabular-nums">
                          {formatTimeString(reg.actualin)}
                        </span>
                        <ArrowRight size={12} className="text-slate-300" />
                        <span className="text-[12px] font-black tabular-nums">
                          {formatTimeString(reg.actualout)}
                        </span>
                      </div>
                      <p className="text-[12px] text-slate-500 italic mt-3">
                        &quot;{reg.description}&quot;
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <button
                      onClick={() => handleAction(reg._id, "Approved")}
                      className="flex items-center gap-2 px-6 py-3 bg-white text-emerald-600 text-[11px] font-bold uppercase tracking-widest rounded-2xl border border-emerald-100 hover:bg-emerald-50 active:scale-95 transition-all"
                    >
                      <Check size={16} strokeWidth={3} /> Approve
                    </button>
                    <button
                      onClick={() => handleAction(reg._id, "Rejected")}
                      className="flex items-center gap-2 px-6 py-3 bg-white text-rose-500 text-[11px] font-bold uppercase tracking-widest rounded-2xl border border-rose-100 hover:bg-rose-50 active:scale-95 transition-all"
                    >
                      <X size={16} strokeWidth={3} /> Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. ATTENDANCE LOG */}
      <div className="bg-white p-8 rounded-[48px] border border-slate-100 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-10 gap-6">
          <h3 className="text-2xl font-black text-slate-800 tracking-tight">
            Attendance Log
          </h3>
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative group">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"
              />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search employee..."
                className="pl-12 pr-6 py-4 rounded-[22px] bg-slate-50 text-[13px] outline-none w-64 font-bold"
              />
            </div>
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="appearance-none pl-6 pr-12 py-4 rounded-[22px] bg-indigo-50 text-indigo-600 text-[11px] font-black uppercase tracking-widest outline-none border border-indigo-100 cursor-pointer transition-all hover:bg-indigo-100/50"
              >
                <option value="all">All Status</option>
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
                <option value="halfday">Half Day</option>
                <option value="ontime">On Time</option>
                <option value="onleave">On Leave</option>
                <option value="overtime">Overtime</option>
                <option value="earlyleaver">Early Leaver</option>
                <option value="missedout">Missed Out</option>
              </select>
              {/* Optional: You can keep your ChevronDown icon here if you have one positioned absolutely */}
            </div>
            <button
              onClick={fetchAdminData}
              className="w-14 h-14 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-indigo-600 active:scale-95"
            >
              <RefreshCw
                size={20}
                className={isLoading ? "animate-spin" : ""}
              />
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-12 px-8 mb-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">
            <div className="col-span-3">Employee Details</div>
            <div className="col-span-2">Date</div>
            <div className="col-span-2 text-center">In Time</div>
            <div className="col-span-2 text-center">Out Time</div>
            <div className="col-span-1 text-center">Hours</div>
            <div className="col-span-2 text-right">Status / Action</div>
          </div>

          {isLoading ? (
            <div className="py-24 text-center text-slate-400 font-bold uppercase tracking-[0.2em]">
              Syncing Records...
            </div>
          ) : (
            filteredData.map((row) => (
              <div
                key={row.id}
                className={`grid grid-cols-12 items-center px-8 py-5 rounded-[28px] border-2 transition-all ${
                  editingId === row.id
                    ? "border-indigo-400 bg-white shadow-xl scale-[1.01]"
                    : "bg-slate-50/50 border-transparent"
                }`}
              >
                <div className="col-span-3 flex items-center gap-5">
                  <div
                    className={`w-12 h-12 rounded-2xl ${row.color} text-white flex items-center justify-center font-black text-sm shadow-md`}
                  >
                    {row.initial}
                  </div>
                  <div>
                    <h6 className="text-[15px] font-bold text-slate-800 tracking-tight">
                      {row.name}
                    </h6>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">
                      {row.dept}
                    </p>
                  </div>
                </div>
                <div className="col-span-2 text-[13px] font-bold text-slate-600 tabular-nums">
                  {row.date}
                </div>
                <div className="col-span-2 px-3">
                  {editingId === row.id ? (
                    <input
                      type="text"
                      value={row.in}
                      onChange={(e) =>
                        handleInputChange(row.id, "in", e.target.value)
                      }
                      className="w-full text-center py-2.5 rounded-xl bg-white border border-indigo-200 text-[12px] font-bold text-indigo-600 shadow-inner outline-none"
                    />
                  ) : (
                    <div className="text-center text-[12px] font-bold text-slate-700 bg-white/80 py-2.5 rounded-xl border border-slate-100/60 shadow-sm">
                      {row.in}
                    </div>
                  )}
                </div>
                <div className="col-span-2 px-3">
                  {editingId === row.id ? (
                    <input
                      type="text"
                      value={row.out}
                      onChange={(e) =>
                        handleInputChange(row.id, "out", e.target.value)
                      }
                      className="w-full text-center py-2.5 rounded-xl bg-white border border-indigo-200 text-[12px] font-bold text-indigo-600 shadow-inner outline-none"
                    />
                  ) : (
                    <div className="text-center text-[12px] font-bold text-slate-700 bg-white/80 py-2.5 rounded-xl border border-slate-100/60 shadow-sm">
                      {row.out}
                    </div>
                  )}
                </div>
                <div
                  className={`col-span-1 text-center text-[14px] font-black tabular-nums ${
                    row.hrs === "Invalid Time"
                      ? "text-rose-500 animate-pulse"
                      : "text-slate-800"
                  }`}
                >
                  {row.hrs}
                </div>
                <div className="col-span-2 flex items-center justify-end gap-4">
                  {editingId === row.id ? (
                    <select
                      value={row.type}
                      onChange={(e) =>
                        handleInputChange(row.id, "type", e.target.value)
                      }
                      className="px-3 py-2.5 rounded-xl border border-indigo-200 text-[10px] font-black uppercase text-indigo-600 bg-white outline-none"
                    >
                      <option value="present">Present</option>
                      <option value="absent">Absent</option>
                      <option value="late">Late</option>
                      <option value="halfday">Half Day</option>
                    </select>
                  ) : (
                    <span
                      className={`min-w-[95px] text-center py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest border bg-white shadow-sm ${
                        row.type === "present"
                          ? "text-emerald-600 border-emerald-100"
                          : row.type === "absent"
                          ? "text-rose-600 border-rose-100"
                          : "text-orange-600 border-orange-100"
                      }`}
                    >
                      {row.status}
                    </span>
                  )}
                  {editingId === row.id ? (
                    <button
                      disabled={row.hrs === "Invalid Time"}
                      onClick={() => saveRow(row.id)}
                      className={`p-3 rounded-2xl text-white shadow-lg active:scale-90 transition-opacity ${
                        row.hrs === "Invalid Time"
                          ? "bg-slate-300 cursor-not-allowed opacity-50"
                          : "bg-indigo-600"
                      }`}
                    >
                      <Save size={18} />
                    </button>
                  ) : (
                    <button
                      onClick={() => setEditingId(row.id)}
                      className="p-3 rounded-2xl bg-white border border-slate-100 text-slate-400 hover:text-indigo-600 active:scale-90 shadow-sm"
                    >
                      <Pencil size={18} />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
