"use client";

import React, { useEffect, useCallback, useState } from "react";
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
  Calendar,
  Coffee, // Added for Leave icon
  Play, // Added for Resume icon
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
  userProfile,
}) {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [isTodayBlocked, setIsTodayBlocked] = useState(false);
  const [isOnBreak, setIsOnBreak] = useState(false); // New state for break logic

  const [totalBreakMinutes, setTotalBreakMinutes] = useState(0);
  const [breakStartTime, setBreakStartTime] = useState(null);

  useEffect(() => {
    const initializeDates = async () => {
      try {
        const { timestamp } = await getServerTime();
        const today = new Date(timestamp).toISOString().split("T");
        setFromDate(today);
        setToDate(today);
      } catch (error) {
        console.error("Error setting initial server dates:", error);
      }
    };
    initializeDates();
  }, []);

  const formatSmartTime = (totalMinutes) => {
    if (!totalMinutes || totalMinutes <= 0) return "0 hours";
    if (totalMinutes < 60) return `${Math.round(totalMinutes)} mins`;
    const hrs = Number((totalMinutes / 60).toFixed(1));
    return `${hrs} ${hrs === 1 ? "hour" : "hours"}`;
  };

  const fetchRecords = useCallback(async () => {
    const storedId = localStorage.getItem("loginID");
    if (!storedId) return;

    setIsLoading(true);
    try {
      const { timestamp } = await getServerTime();
      const todayStr = new Date(timestamp).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

      const response = await fetch("/api/attendance/checkIn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: storedId,
          checkinDatetime: new Date(timestamp),
          fetchHistory: true,
          fromDate: fromDate,
          toDate: toDate,
        }),
      });

      const data = await response.json();
      if (
        response.ok &&
        (!data || (Array.isArray(data) && data.length === 0))
      ) {
        setHistory([]);
        setIsTodayBlocked(false);
        return;
      }

      const recordsArray = Array.isArray(data) ? data : [data];

      if (response.ok && recordsArray.length > 0) {
        const formattedHistory = recordsArray.map((record, i) => {
          const cIn = record.checkIn ? new Date(record.checkIn) : null;
          const cOut = record.checkOut ? new Date(record.checkOut) : null;
          const displayDate = record.date ? new Date(record.date) : new Date();
          const displayDateStr = displayDate.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          });

          // ✅ SYNC TODAY'S DATA TO UI STATES
          if (displayDateStr === todayStr) {
            if (!record.checkIn && !record.checkOut) {
              setIsTodayBlocked(true);
            } else {
              setIsTodayBlocked(false);

              // Sync break status and total break time from DB
              if (record.isOnBreak !== undefined)
                setIsOnBreak(record.isOnBreak);
              if (record.breakTime !== undefined)
                setTotalBreakMinutes(record.breakTime);

              if (record.checkIn && !record.checkOut) {
                setIsCheckedIn(true);
                setCheckInTime(cIn);
                setShiftEnded(false);
              } else if (record.checkIn && record.checkOut) {
                setIsCheckedIn(false);
                setShiftEnded(true);
                setCheckInTime(cIn);
                setCheckOutTime(cOut);
                // Bind Actual Work (Net) to the main timer display
                setWorkingHours(formatSmartTime(record.actualWork || 0));
              }
            }
          }

          const lowerStatus = record.status?.toLowerCase() || "";
          let category = "present";
          if (lowerStatus === "absent") category = "absent";
          else if (lowerStatus === "onleave") category = "onleave";
          else if (record.countHalfDay > 0) category = "halfday";
          else if (record.countLate > 0) category = "late";

          return {
            id: record._id || i,
            date: displayDateStr,
            time: cIn
              ? `${cIn.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true })} — ${
                  cOut
                    ? cOut.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                      })
                    : "Active"
                }`
              : "---",
            hours:
              record.actualWork !== undefined
                ? formatSmartTime(record.actualWork)
                : record.totalHours
                  ? formatSmartTime(record.totalHours)
                  : "",
            rawMinutes: record.actualWork || record.totalHours || 0,
            status: record.status || "Present",
            type: category,
            lateCount: record.countLate || 0,
            halfDayCount: record.countHalfDay || 0,
            isAbsent: lowerStatus === "absent" || lowerStatus === "onleave",
          };
        });
        setHistory(formattedHistory);
      } else {
        setHistory([]);
        setIsTodayBlocked(false);
      }
    } catch (error) {
      console.error("Failed to fetch history:", error);
      setHistory([]);
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setIsLoading, setHistory, fromDate, toDate]);

  useEffect(() => {
    if (fromDate && toDate) fetchRecords();
  }, [fromDate, toDate, fetchRecords]);

  const handleCheckIn = async () => {
    const storedId = localStorage.getItem("loginID");
    if (!storedId || isTodayBlocked) return;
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
        setIsOnBreak(false);
        fetchRecords();
      }
    } catch (e) {
      console.error("Check-in error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBreak = async () => {
    const storedId = localStorage.getItem("loginID");
    if (!storedId || !isCheckedIn || isOnBreak) return;
    setIsLoading(true);
    try {
      const { timestamp } = await getServerTime();
      const response = await fetch("/api/attendance/checkIn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: storedId,
          timestamp,
          action: "break",
        }),
      });
      if (response.ok) {
        setIsOnBreak(true);
        setBreakStartTime(new Date(timestamp));
        // We don't need to manually set totalBreakMinutes here,
        // fetchRecords will get the latest from the DB.
        await fetchRecords();
      }
    } catch (e) {
      console.error("Break error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResume = async () => {
    const storedId = localStorage.getItem("loginID");
    if (!storedId || !isCheckedIn || !isOnBreak) return;
    setIsLoading(true);
    try {
      const { timestamp } = await getServerTime();

      // We just tell the API "Resume now".
      // The API already knows when the break started from the 'lastBreakStart' field in DB.
      const response = await fetch("/api/attendance/checkIn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: storedId,
          timestamp,
          action: "resume",
        }),
      });

      if (response.ok) {
        setIsOnBreak(false);
        setBreakStartTime(null);
        // This is the most important part: refresh all stats from the DB
        await fetchRecords();
      }
    } catch (e) {
      console.error("Resume error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckOut = async () => {
    const storedId = localStorage.getItem("loginID");
    if (!storedId || isTodayBlocked) return;
    setIsLoading(true);
    try {
      const { timestamp } = await getServerTime();

      // Again, let the API calculate final totalHours and actualWork
      // using its own stored checkIn and breakTime values.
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
        setIsCheckedIn(false);
        setIsOnBreak(false);
        setShiftEnded(true);
        await fetchRecords();
      }
    } catch (e) {
      console.error("Check-out error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const displayProgress = isTodayBlocked ? 0 : progress;

  return (
    <div className="cursor-default select-none space-y-10">
      {/* 1. TOP STATS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          {
            label: "Present",
            val: history
              .filter(
                (h) =>
                  h.type === "present" ||
                  h.type === "late" ||
                  h.type === "halfday",
              )
              .length.toString(),
            icon: CheckCircle2,
            color: "text-emerald-600",
            bg: "bg-emerald-50/60",
            border: "border-emerald-100",
          },
          {
            label: "Absent",
            val: history
              .filter((h) => h.type === "absent" || h.type === "onleave")
              .length.toString(),
            icon: XCircle,
            color: "text-rose-600",
            bg: "bg-rose-50/60",
            border: "border-rose-100",
          },
          {
            label: "Half Days",
            val: history
              .reduce((total, item) => total + (item.halfDayCount || 0), 0)
              .toString(),
            icon: Clock,
            color: "text-amber-600",
            bg: "bg-amber-50/60",
            border: "border-amber-100",
          },
          {
            label: "Late",
            val: history
              .reduce((total, item) => total + (item.lateCount || 0), 0)
              .toString(),
            icon: AlertTriangle,
            color: "text-orange-600",
            bg: "bg-orange-50/60",
            border: "border-orange-100",
          },
          {
            label: "Total Work",
            val: formatSmartTime(
              history.reduce((acc, curr) => acc + (curr.rawMinutes || 0), 0),
            ),
            icon: TrendingUp,
            color: "text-indigo-600",
            bg: "bg-indigo-50/60",
            border: "border-indigo-100",
          },
        ].map((s, i) => (
          <div
            key={i}
            className={`flex items-center gap-4 p-4 rounded-[22px] border shadow-sm transition-all duration-300 hover:shadow-md hover:bg-white group ${s.bg} ${s.border}`}
          >
            <div
              className={`flex-shrink-0 w-10 h-10 rounded-xl bg-white flex items-center justify-center ${s.color} shadow-sm group-hover:scale-110 transition-transform`}
            >
              <s.icon size={18} strokeWidth={2.5} />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-lg md:text-xl font-black text-slate-800 leading-tight tracking-tight truncate">
                {s.val || 0}
              </span>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest truncate">
                {s.label}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-8 w-full items-start">
        {/* LEFT SIDEBAR: SESSION ACTIVE/INACTIVE (Compact & Modern) */}
        <div className="w-full lg:w-[420px] sticky top-8">
          <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-[0_20px_50px_rgb(0,0,0,0.03)] relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50/40 blur-3xl -z-10 rounded-full translate-x-8 -translate-y-8" />

            <div className="flex items-center gap-4 mb-8">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${isCheckedIn && !isTodayBlocked ? "bg-emerald-50 text-emerald-600 shadow-sm" : "bg-slate-50 text-slate-300"}`}
              >
                {isCheckedIn && !isTodayBlocked ? (
                  <CircleDot
                    size={22}
                    className={!isOnBreak ? "animate-pulse" : ""}
                  />
                ) : (
                  <Clock size={22} />
                )}
              </div>
              <div>
                <h5 className="text-sm font-bold text-slate-800 tracking-tight leading-none">
                  {isTodayBlocked
                    ? "Record Locked"
                    : isCheckedIn
                      ? isOnBreak
                        ? "On Break"
                        : "Active"
                      : "Inactive"}
                </h5>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">
                  {isTodayBlocked
                    ? "Marked Absent"
                    : isCheckedIn
                      ? isOnBreak
                        ? "Paused"
                        : "Recording"
                      : "Please check in"}
                </p>
              </div>
            </div>

            <div
              className={`timer-font text-[64px] font-bold tracking-tighter tabular-nums leading-none mb-8 flex justify-center ${isCheckedIn && !isTodayBlocked ? "text-slate-800" : "text-slate-200"}`}
            >
              {isTodayBlocked ? "00:00:00" : workingHours}
            </div>

            <div className="space-y-3 mb-8 px-1">
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
                <span className="text-slate-400">Progress</span>
                <span className="text-indigo-600">{displayProgress}%</span>
              </div>
              <div className="h-2.5 w-full bg-slate-100 rounded-full p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-1000"
                  style={{ width: `${displayProgress}%` }}
                />
              </div>
            </div>

            <div
              className={`mb-8 p-5 rounded-[24px] border flex items-center gap-4 transition-colors ${isTodayBlocked ? "bg-rose-50 border-rose-100" : isCheckedIn ? "bg-emerald-50/40 border-emerald-100" : shiftEnded ? "bg-indigo-50/40 border-indigo-100" : "bg-slate-50 border-slate-100"}`}
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center bg-white shadow-sm flex-shrink-0">
                {isTodayBlocked ? (
                  <AlertTriangle size={18} className="text-rose-500" />
                ) : isCheckedIn ? (
                  <CircleDot
                    size={18}
                    className={`text-emerald-500 ${!isOnBreak && "animate-pulse"}`}
                  />
                ) : shiftEnded ? (
                  <CheckCircle2 size={18} className="text-indigo-500" />
                ) : (
                  <XCircle size={18} className="text-slate-300" />
                )}
              </div>
              <div className="flex flex-col w-full">
                {isTodayBlocked ? (
                  <>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-rose-600">
                      Status
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      Unavailable
                    </span>
                  </>
                ) : isCheckedIn ? (
                  <div className="grid grid-cols-2 gap-2 w-full">
                    <div className="flex flex-col border-r border-slate-100">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-600">
                        {isOnBreak ? "Started" : "In"}
                      </span>
                      <span className="text-xs font-bold text-slate-800">
                        {(isOnBreak
                          ? breakStartTime
                          : checkInTime
                        )?.toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: true,
                        })}
                      </span>
                    </div>
                    <div className="flex flex-col pl-1">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-amber-600">
                        Break
                      </span>
                      <span className="text-xs font-bold text-slate-800">
                        {formatSmartTime(totalBreakMinutes)}
                      </span>
                    </div>
                  </div>
                ) : shiftEnded ? (
                  <div className="grid grid-cols-3 gap-1 w-full">
                    <div className="flex flex-col border-r border-slate-100">
                      <span className="text-[8px] font-bold uppercase tracking-wider text-slate-400">
                        Total
                      </span>
                      <span className="text-[11px] font-bold text-slate-600">
                        {checkInTime && checkOutTime
                          ? formatSmartTime(
                              (new Date(checkOutTime) - new Date(checkInTime)) /
                                60000,
                            )
                          : "0h"}
                      </span>
                    </div>
                    <div className="flex flex-col border-r border-slate-100 px-1">
                      <span className="text-[8px] font-bold uppercase tracking-wider text-indigo-600">
                        Actual
                      </span>
                      <span className="text-[11px] font-bold text-slate-800">
                        {workingHours}
                      </span>
                    </div>
                    <div className="flex flex-col pl-1">
                      <span className="text-[8px] font-bold uppercase tracking-wider text-amber-600">
                        Break
                      </span>
                      <span className="text-[11px] font-bold text-slate-800">
                        {formatSmartTime(totalBreakMinutes)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <span className="text-[10px] font-semibold text-slate-400 italic">
                    No activity today
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={handleCheckIn}
                disabled={
                  isCheckedIn || shiftEnded || isLoading || isTodayBlocked
                }
                className={`cursor-pointer py-3.5 rounded-[20px] font-bold text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 transition-all duration-300 ${!isCheckedIn && !shiftEnded && !isTodayBlocked ? "bg-emerald-500 text-white shadow-lg shadow-emerald-100" : "bg-slate-50 text-slate-300 cursor-not-allowed"}`}
              >
                <LogIn size={16} /> Check In
              </button>
              <button
                onClick={handleBreak}
                disabled={
                  !isCheckedIn ||
                  isOnBreak ||
                  shiftEnded ||
                  isLoading ||
                  isTodayBlocked
                }
                className={`cursor-pointer py-3.5 rounded-[20px] font-bold text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 transition-all duration-300 ${isCheckedIn && !isOnBreak ? "bg-amber-500 text-white shadow-lg shadow-amber-100" : "bg-slate-50 text-slate-300 cursor-not-allowed"}`}
              >
                <Coffee size={16} /> Break
              </button>
              <button
                onClick={handleResume}
                disabled={
                  !isOnBreak || shiftEnded || isLoading || isTodayBlocked
                }
                className={`cursor-pointer py-3.5 rounded-[20px] font-bold text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 transition-all duration-300 ${isOnBreak ? "bg-emerald-600 text-white shadow-lg shadow-emerald-100" : "bg-slate-50 text-slate-300 cursor-not-allowed"}`}
              >
                <Play size={16} /> Resume
              </button>
              <button
                onClick={handleCheckOut}
                disabled={
                  !isCheckedIn || shiftEnded || isLoading || isTodayBlocked
                }
                className={`cursor-pointer py-3.5 rounded-[20px] font-bold text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 transition-all duration-300 ${isCheckedIn && !shiftEnded && !isTodayBlocked ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100" : "bg-slate-50 text-slate-300 cursor-not-allowed"}`}
              >
                <LogOut size={16} /> Check Out
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT CONTENT: ACTIVITY & REGULARIZATION (Large Width) */}
        <div className="flex-1 w-full">
          <div className="bg-white p-10 rounded-[48px] border border-slate-100 shadow-[0_20px_60px_rgb(0,0,0,0.03)] flex flex-col h-[740px]">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
              <div className="flex p-1.5 bg-slate-50 rounded-[22px] self-start">
                <button
                  onClick={() => setActiveTab("activity")}
                  className={`cursor-pointer px-8 py-3.5 rounded-[18px] text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === "activity" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-400"}`}
                >
                  Activity
                </button>
                <button
                  onClick={() => setActiveTab("regularization")}
                  className={`cursor-pointer px-8 py-3.5 rounded-[18px] text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === "regularization" ? "bg-white text-amber-600 shadow-sm" : "text-slate-400"}`}
                >
                  Regularization
                </button>
              </div>

              <div className="flex items-center bg-slate-50/80 p-1.5 rounded-[22px] border border-slate-100 gap-2">
                <div className="flex items-center px-4 py-2 bg-white rounded-[18px] shadow-xs border border-slate-50">
                  <Calendar size={14} className="text-indigo-500 mr-2" />
                  <div className="flex flex-col">
                    <span className="text-[7px] font-black uppercase text-slate-400 leading-none mb-1">
                      From
                    </span>
                    <input
                      type="date"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      className="text-[11px] font-bold text-slate-700 outline-none bg-transparent cursor-pointer"
                    />
                  </div>
                </div>
                <div className="flex items-center px-4 py-2 bg-white rounded-[18px] shadow-xs border border-slate-50">
                  <div className="flex flex-col">
                    <span className="text-[7px] font-black uppercase text-slate-400 leading-none mb-1">
                      To
                    </span>
                    <input
                      type="date"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                      className="text-[11px] font-bold text-slate-700 outline-none bg-transparent cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-grow overflow-y-auto pr-2 space-y-4 hide-scrollbar">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center h-full gap-4">
                  <div className="w-10 h-10 border-4 border-slate-100 border-t-indigo-500 rounded-full animate-spin" />
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Searching...
                  </p>
                </div>
              ) : activeTab === "activity" ? (
                history.length > 0 ? (
                  history.map((h, i) => {
                    const isPresent = h.type === "present";
                    const isAbsent = h.type === "absent";
                    const isHalfDay = h.type === "halfday";
                    const isOnLeave = h.type === "onleave";
                    return (
                      <div
                        key={i}
                        className={`p-6 rounded-[28px] border-2 transition-all duration-300 flex items-center justify-between shadow-sm 
                  ${isPresent ? "bg-emerald-50/50 border-emerald-100/60" : isAbsent ? "bg-rose-50/50 border-rose-100/60" : isOnLeave ? "bg-blue-50/50 border-blue-100/60" : isHalfDay ? "bg-amber-50/50 border-amber-100/60" : "bg-orange-50/50 border-orange-100/60"}`}
                      >
                        <div className="flex items-center gap-6">
                          <div
                            className={`w-14 h-14 rounded-2xl bg-white flex items-center justify-center shadow-sm ${isPresent ? "text-emerald-500" : isAbsent ? "text-rose-500" : isOnLeave ? "text-blue-500" : "text-amber-500"}`}
                          >
                            {isAbsent ? (
                              <XCircle size={22} />
                            ) : isOnLeave ? (
                              <Coffee size={22} />
                            ) : isHalfDay ? (
                              <Clock size={22} />
                            ) : (
                              <CheckCircle2 size={22} />
                            )}
                          </div>
                          <div>
                            <h6 className="text-[15px] font-bold text-slate-800 tracking-tight">
                              {h.date}
                            </h6>
                            <p className="text-[12px] font-semibold text-slate-500 mt-1">
                              {h.time}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-10">
                          {h.hours && (
                            <span className="text-[14px] font-black text-slate-700 tabular-nums">
                              {h.hours}
                            </span>
                          )}
                          <span
                            className={`min-w-[110px] text-center py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest border bg-white shadow-sm ${isPresent ? "text-emerald-600 border-emerald-100" : isAbsent ? "text-rose-600 border-rose-100" : isOnLeave ? "text-blue-600 border-blue-100" : isHalfDay ? "text-amber-600 border-amber-100" : "text-orange-600 border-orange-100"}`}
                          >
                            {h.status}
                          </span>
                          <ChevronRight size={20} className="text-slate-300" />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex flex-col items-center justify-center h-full py-20 text-slate-400 gap-3">
                    <Calendar size={48} className="opacity-20" />
                    <p className="text-sm font-semibold">No activity found</p>
                  </div>
                )
              ) : (
                (() => {
                  const filteredRegs = regRequests?.filter((req) => {
                    if (!fromDate || !toDate) return true;
                    const dateVal = req.regularizationdate?.$date || req.date;
                    if (!dateVal) return true;
                    const reqDate = new Date(dateVal).setHours(0, 0, 0, 0);
                    const start = new Date(fromDate).setHours(0, 0, 0, 0);
                    const end = new Date(toDate).setHours(23, 59, 59, 999);
                    return reqDate >= start && reqDate <= end;
                  });
                  return filteredRegs?.length > 0 ? (
                    filteredRegs.map((req, i) => (
                      <div
                        key={req._id?.$oid || i}
                        className="p-6 bg-white rounded-3xl border border-slate-100 shadow-sm flex flex-col gap-3 mb-4"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <h6 className="text-[14px] font-bold text-slate-800">
                              {req.regularizationdate?.$date
                                ? new Date(
                                    req.regularizationdate.$date,
                                  ).toLocaleDateString("en-GB", {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                  })
                                : req.date || "N/A"}
                            </h6>
                            <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider mt-1">
                              {req.correctioncategory || req.type} Correction
                            </p>
                          </div>
                          <span
                            className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-xl border ${req.status === "Approved" ? "bg-emerald-50 text-emerald-600 border-emerald-100" : req.status === "Rejected" ? "bg-rose-50 text-rose-600 border-rose-100" : "bg-amber-50 text-amber-600 border-amber-100"}`}
                          >
                            {req.status}
                          </span>
                        </div>
                        <div className="pl-4 border-l-3 border-slate-100">
                          <p className="text-[13px] text-slate-500 font-medium leading-relaxed italic">
                            {req.description}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full py-20 text-slate-400 gap-3">
                      <AlertTriangle size={32} className="opacity-20" />
                      <p className="text-sm font-semibold">No requests found</p>
                    </div>
                  );
                })()
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
