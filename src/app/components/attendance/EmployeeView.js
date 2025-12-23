"use client";

import React, { useEffect, useCallback } from "react";
import {
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  TrendingUp,
  LogIn,
  LogOut,
  CircleDot,
  RefreshCw,
  ChevronRight,
  FileText,
  Calendar,
} from "lucide-react";
import { getServerTime } from "@/app/components/attendance/serverTime";

export default function EmployeeView({
  workingHours,
  decimalHours,
  progress,
  isCheckedIn,
  checkInTime,
  checkOutTime,
  shiftEnded,
  activeTab,
  setActiveTab,
  history,
  regRequests,
  isLoading,
  setHistory,
  setIsLoading,
  setCheckInTime,
  setCheckOutTime,
  setIsCheckedIn,
  setShiftEnded,
  setWorkingHours,
  userProfile, // From Parent
}) {
  // HELPER: Smart Format (mins if < 60, hours if >= 60)
  const formatSmartTime = (totalMinutes) => {
    if (!totalMinutes || totalMinutes <= 0) return "0 mins";

    if (totalMinutes < 60) {
      // Show as minutes (e.g., 2 mins)
      return `${Math.round(totalMinutes)} mins`;
    } else {
      // Show as decimal hours (e.g., 1.50 hours)
      const hrs = (totalMinutes / 60).toFixed(2);
      return `${hrs} hours`;
    }
  };

  const fetchRecords = useCallback(async () => {
    const storedId = localStorage.getItem("loginID");
    if (!storedId) return;

    try {
      const { timestamp } = await getServerTime();

      const response = await fetch("/api/attendance/checkIn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: storedId,
          checkinDatetime: new Date(timestamp),
          fetchHistory: true,
        }),
      });

      const data = await response.json();
      const recordsArray = Array.isArray(data) ? data : [data];

      if (response.ok && recordsArray.length > 0) {
        const formattedHistory = recordsArray.map((record, i) => {
          const cIn = record.checkIn ? new Date(record.checkIn) : null;
          const cOut = record.checkOut ? new Date(record.checkOut) : null;

          return {
            id: record._id?.$oid || i,
            date: record.checkIn
              ? new Date(record.checkIn).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : "Today",
            time: cIn
              ? `${cIn.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })} — ${
                  cOut
                    ? cOut.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                      })
                    : "Active"
                }`
              : "---",
            // APPLY SMART FORMAT HERE
            hours: record.totalHours ? formatSmartTime(record.totalHours) : "",
            rawMinutes: record.totalHours || 0,
            status: record.status || "Present",
            type:
              record.status?.toLowerCase() === "absent" ? "absent" : "present",
          };
        });
        setHistory(formattedHistory);
      }
    } catch (error) {
      console.error("Failed to fetch history:", error);
    } finally {
      setIsLoading(false);
    }
  }, [setIsLoading, setHistory]);

  useEffect(() => {
    if (history.length === 0) {
      fetchRecords();
    }
  }, [fetchRecords, history.length]);

  const handleCheckIn = async () => {
    const storedId = localStorage.getItem("loginID");
    if (!storedId) return;

    setIsLoading(true);
    try {
      const { timestamp } = await getServerTime();
      
      const response = await fetch("/api/attendance/checkIn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: storedId,
          timestamp: timestamp,
          action: "checkin",
        }),
      });

      if (response.ok) {
        setCheckInTime(new Date(timestamp));
        setCheckOutTime(null);
        setIsCheckedIn(true);
        setShiftEnded(false);
        setWorkingHours("00:00:00");
        fetchRecords();
      }
    } catch (e) {
      console.error("Check-in error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckOut = async () => {
    const storedId = localStorage.getItem("loginID");
    if (!storedId) return;

    setIsLoading(true);
    try {
      const { timestamp } = await getServerTime();
      const response = await fetch("/api/attendance/checkIn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: storedId,
          timestamp: timestamp,
          action: "checkout",
        }),
      });

      if (response.ok) {
        setCheckOutTime(new Date(timestamp));
        setShiftEnded(true);
        setIsCheckedIn(false);
        fetchRecords();
      }
    } catch (e) {
      console.error("Check-out error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const getInitials = (name) =>
    name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase() || "??";

  return (
    <div className="space-y-10">
      {/* TOP STATS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
        {[
          {
            label: "Present",
            val: history.filter((h) => h.type === "present").length.toString(),
            icon: CheckCircle2,
            color: "text-emerald-600",
            bg: "bg-emerald-50/60",
            border: "border-emerald-100",
          },
          {
            label: "Absent",
            val: history.filter((h) => h.type === "absent").length.toString(),
            icon: XCircle,
            color: "text-rose-600",
            bg: "bg-rose-50/60",
            border: "border-rose-100",
          },
          {
            label: "Half Days",
            val: "0",
            icon: Clock,
            color: "text-amber-600",
            bg: "bg-amber-50/60",
            border: "border-amber-100",
          },
          {
            label: "Late",
            val: "0",
            icon: AlertTriangle,
            color: "text-orange-600",
            bg: "bg-orange-50/60",
            border: "border-orange-100",
          },
          {
            label: "Total Work",
            // Sum minutes and format smartly
            val: formatSmartTime(
              history.reduce((acc, curr) => acc + (curr.rawMinutes || 0), 0)
            ),
            suffix: "",
            icon: TrendingUp,
            color: "text-indigo-600",
            bg: "bg-indigo-50/60",
            border: "border-indigo-100",
          },
        ].map((s, i) => (
          <div
            key={i}
            className={`flex flex-col items-center p-6 rounded-[28px] border-2 shadow-sm transition-all duration-300 hover:shadow-md ${s.bg} ${s.border}`}
          >
            <div
              className={`w-12 h-12 rounded-2xl bg-white flex items-center justify-center ${s.color} mb-4 shadow-sm`}
            >
              <s.icon size={22} strokeWidth={2.5} />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-bold text-slate-800 tracking-tight leading-none text-center">
                {s.val}
              </span>
              {s.suffix && (
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">
                  {s.suffix}
                </span>
              )}
            </div>
            <p className="text-[10px] font-bold text-slate-500 mt-2 uppercase tracking-[0.15em]">
              {s.label}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-8">
          <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm flex items-center gap-5">
            <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg shadow-indigo-100">
              {getInitials(userProfile?.fullName || "Ahmed Hassan")}
            </div>
            <div>
              <h4 className="text-xl font-bold text-slate-800 leading-tight tracking-tight">
                {userProfile?.fullName || "Ahmed Hassan"}
              </h4>
              <p className="text-[11px] font-semibold text-indigo-500/70 mt-0.5 uppercase tracking-wider">
                {userProfile?.jd || "Engineering • Software Architecture"}
              </p>
            </div>
          </div>

          <div className="bg-white p-10 rounded-[48px] border border-slate-100 shadow-[0_20px_60px_rgb(0,0,0,0.03)] relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50/40 blur-3xl -z-10 rounded-full translate-x-10 -translate-y-10" />

            <div className="flex items-start gap-4 mb-12">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                  isCheckedIn
                    ? "bg-emerald-50 text-emerald-600 shadow-sm"
                    : "bg-slate-50 text-slate-300"
                }`}
              >
                {isCheckedIn ? (
                  <CircleDot size={24} className="animate-pulse" />
                ) : (
                  <Clock size={24} />
                )}
              </div>
              <div>
                <h5 className="text-base font-bold text-slate-800 tracking-tight">
                  {isCheckedIn ? "Time Tracking Active" : "Session Inactive"}
                </h5>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                  {isCheckedIn
                    ? "Recording your work hours"
                    : "Please check in to start"}
                </p>
              </div>
            </div>

            <div
              className={`timer-font text-[88px] font-bold tracking-tighter tabular-nums leading-none mb-12 flex justify-center ${
                isCheckedIn ? "text-slate-800" : "text-slate-200"
              }`}
            >
              {workingHours}
            </div>

            <div className="space-y-4 mb-10 px-1">
              <div className="flex justify-between text-[11px] font-bold uppercase tracking-widest">
                <span className="text-slate-400">Shift Progress</span>
                <span className="text-indigo-600">{progress}%</span>
              </div>
              <div className="h-3 w-full bg-slate-100 rounded-full p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-1000"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div
              className={`mb-10 p-6 rounded-[28px] border-2 flex items-center gap-5 transition-colors ${
                isCheckedIn
                  ? "bg-emerald-50/40 border-emerald-100"
                  : shiftEnded
                  ? "bg-indigo-50/40 border-indigo-100"
                  : "bg-slate-50 border-slate-100"
              }`}
            >
              <div className="w-11 h-11 rounded-full flex items-center justify-center bg-white shadow-sm">
                {isCheckedIn ? (
                  <CircleDot
                    size={20}
                    className="text-emerald-500 animate-pulse"
                  />
                ) : shiftEnded ? (
                  <CheckCircle2 size={20} className="text-indigo-500" />
                ) : (
                  <XCircle size={20} className="text-slate-300" />
                )}
              </div>
              <div className="flex flex-col">
                {isCheckedIn ? (
                  <>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 mb-0.5">
                      Punch-In at
                    </span>
                    <span className="text-sm font-bold text-slate-800">
                      {checkInTime?.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                      })}
                    </span>
                  </>
                ) : shiftEnded ? (
                  <>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 mb-0.5">
                      Total Duration
                    </span>
                    <span className="text-sm font-bold text-slate-800">
                      {decimalHours}
                    </span>
                  </>
                ) : (
                  <span className="text-[11px] font-semibold text-slate-400 italic">
                    No activity recorded today
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <button
                onClick={handleCheckIn}
                // ADD shiftEnded HERE
                disabled={isCheckedIn || shiftEnded || isLoading}
                className={`group py-4 rounded-[22px] font-bold text-[11px] uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all duration-300 ${
                  !isCheckedIn && !shiftEnded // Update color logic so it looks disabled if shiftEnded
                    ? "bg-emerald-500 text-white shadow-xl shadow-emerald-200 active:scale-95"
                    : "bg-slate-50 text-slate-300 cursor-not-allowed"
                }`}
              >
                {isLoading && !isCheckedIn ? (
                  <RefreshCw className="animate-spin" size={18} />
                ) : (
                  <LogIn size={18} />
                )}{" "}
                Check In
              </button>

              {/* Check-Out Button */}
              <button
                onClick={handleCheckOut}
                // ADD shiftEnded HERE
                disabled={!isCheckedIn || shiftEnded || isLoading}
                className={`group py-4 rounded-[22px] font-bold text-[11px] uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all duration-300 ${
                  isCheckedIn && !shiftEnded // Update color logic
                    ? "bg-indigo-600 text-white shadow-xl shadow-indigo-200 active:scale-95"
                    : "bg-slate-50 text-slate-300 cursor-not-allowed"
                }`}
              >
                <LogOut size={18} /> Check Out
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="bg-white p-8 rounded-[48px] border border-slate-100 shadow-[0_20px_60px_rgb(0,0,0,0.03)] flex flex-col h-[760px]">
            <div className="flex items-center justify-between mb-10">
              <div className="flex p-1.5 bg-slate-50 rounded-[22px]">
                <button
                  onClick={() => setActiveTab("activity")}
                  className={`px-6 py-3 rounded-[18px] text-[10px] font-bold uppercase tracking-widest transition-all ${
                    activeTab === "activity"
                      ? "bg-white text-indigo-600 shadow-sm"
                      : "text-slate-400"
                  }`}
                >
                  Activity
                </button>
                <button
                  onClick={() => setActiveTab("regularization")}
                  className={`px-6 py-3 rounded-[18px] text-[10px] font-bold uppercase tracking-widest transition-all ${
                    activeTab === "regularization"
                      ? "bg-white text-amber-600 shadow-sm"
                      : "text-slate-400"
                  }`}
                >
                  Regularization
                </button>
              </div>
              <button
                onClick={fetchRecords}
                className="w-12 h-12 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-indigo-600 transition-all"
              >
                <RefreshCw
                  size={18}
                  className={isLoading ? "animate-spin text-indigo-500" : ""}
                />
              </button>
            </div>

            <div className="flex-grow overflow-y-auto pr-3 space-y-4 hide-scrollbar">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center h-full gap-4">
                  <div className="w-10 h-10 border-4 border-slate-100 border-t-indigo-500 rounded-full animate-spin" />
                </div>
              ) : activeTab === "activity" ? (
                history.length > 0 ? (
                  history.map((h, i) => (
                    <div
                      key={i}
                      className={`p-5 rounded-[24px] border-2 transition-all duration-300 flex items-center justify-between shadow-sm ${
                        h.type === "present"
                          ? "bg-emerald-50/50 border-emerald-100/60"
                          : "bg-rose-50/50 border-rose-100/60"
                      }`}
                    >
                      <div className="flex items-center gap-5">
                        <div
                          className={`w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-sm ${
                            h.type === "present"
                              ? "text-emerald-500"
                              : "text-rose-500"
                          }`}
                        >
                          {h.type === "present" ? (
                            <CheckCircle2 size={20} />
                          ) : (
                            <XCircle size={20} />
                          )}
                        </div>
                        <div>
                          <h6 className="text-[14px] font-bold text-slate-800 tracking-tight">
                            {h.date}
                          </h6>
                          <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                            {h.time}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-8">
                        {/* SMART HOURS COLUMN */}
                        {h.hours && (
                          <span className="text-[13px] font-black text-slate-700 tabular-nums">
                            {h.hours}
                          </span>
                        )}
                        <span
                          className={`min-w-[90px] text-center py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border bg-white shadow-sm ${
                            h.type === "present"
                              ? "text-emerald-600 border-emerald-100"
                              : "text-rose-600 border-rose-100"
                          }`}
                        >
                          {h.status}
                        </span>
                        <ChevronRight size={18} className="text-slate-300" />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-20 text-slate-400 text-sm font-medium">
                    No activity records found
                  </div>
                )
              ) : regRequests && regRequests.length > 0 ? (
                regRequests.map((req, i) => (
                  <div
                    key={req.id || i}
                    className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-2.5 mb-3 transition-hover hover:border-amber-200"
                  >
                    {/* TOP ROW: Identity & Status */}
                    <div className="flex items-center justify-between">
                      <div>
                        <h6 className="text-[13px] font-bold text-slate-800 leading-tight">
                          {req.date}
                        </h6>
                        <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider mt-0.5">
                          {req.type} Correction
                        </p>
                      </div>

                      <span
                        className={`px-3 py-1 text-[9px] font-black uppercase tracking-widest rounded-lg border
        ${
          req.status === "Approved"
            ? "bg-emerald-50 text-emerald-600 border-emerald-100"
            : req.status === "Rejected"
            ? "bg-rose-50 text-rose-600 border-rose-100"
            : "bg-amber-50 text-amber-600 border-amber-100"
        }
      `}
                      >
                        {req.status}
                      </span>
                    </div>

                    {/* BOTTOM ROW: Direct Description */}
                    <div className="pl-3 border-l-2 border-slate-100">
                      <p className="text-[12px] text-slate-500 font-medium leading-relaxed italic">
                        {req.description}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center h-full py-20 text-slate-400 gap-3">
                  <AlertTriangle size={32} />
                  <p className="text-sm font-semibold">
                    No regularization requests found
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
