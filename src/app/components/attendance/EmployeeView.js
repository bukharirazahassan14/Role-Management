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

  useEffect(() => {
    const initializeDates = async () => {
      try {
        const { timestamp } = await getServerTime();
        const today = new Date(timestamp).toISOString().split("T")[0];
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

          if (
            displayDateStr === todayStr &&
            !record.checkIn &&
            !record.checkOut
          ) {
            setIsTodayBlocked(true);
          } else if (
            displayDateStr === todayStr &&
            (record.checkIn || record.checkOut)
          ) {
            setIsTodayBlocked(false);
          }

          const lowerStatus = record.status?.toLowerCase() || "";

          // ✅ IMPROVED CATEGORY LOGIC: Detects "onleave" specifically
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
            hours: record.totalHours ? formatSmartTime(record.totalHours) : "",
            rawMinutes: record.totalHours || 0,
            status: record.status || "Present", // Keeps "Onleave" or "Absent" as string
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

  const displayProgress = isTodayBlocked ? 0 : progress;

  return (
    <div className="cursor-default select-none space-y-10">
      {/* TOP STATS CARDS */}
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

      <div className="cursor-default select-none grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-8">
          <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm flex items-center gap-5">
            <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg">
              {getInitials(userProfile?.fullName || "")}
            </div>
            <div>
              <h4 className="text-xl font-bold text-slate-800 leading-tight">
                {userProfile?.fullName || ""}
              </h4>
              <p className="text-[11px] font-semibold text-indigo-500/70 uppercase">
                {userProfile?.jd || "Engineering"}
              </p>
            </div>
          </div>

          <div className="bg-white p-10 rounded-[48px] border border-slate-100 shadow-[0_20px_60px_rgb(0,0,0,0.03)] relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50/40 blur-3xl -z-10 rounded-full translate-x-10 -translate-y-10" />
            <div className="flex items-start gap-4 mb-12">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${isCheckedIn && !isTodayBlocked ? "bg-emerald-50 text-emerald-600 shadow-sm" : "bg-slate-50 text-slate-300"}`}
              >
                {isCheckedIn && !isTodayBlocked ? (
                  <CircleDot size={24} className="animate-pulse" />
                ) : (
                  <Clock size={24} />
                )}
              </div>
              <div>
                <h5 className="text-base font-bold text-slate-800 tracking-tight">
                  {isTodayBlocked
                    ? "Record Locked"
                    : isCheckedIn
                      ? "Time Tracking Active"
                      : "Session Inactive"}
                </h5>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                  {isTodayBlocked
                    ? "Marked as Absent/OnLeave"
                    : isCheckedIn
                      ? "Recording work hours"
                      : "Please check in to start"}
                </p>
              </div>
            </div>

            <div
              className={`timer-font text-[88px] font-bold tracking-tighter tabular-nums leading-none mb-12 flex justify-center ${isCheckedIn && !isTodayBlocked ? "text-slate-800" : "text-slate-200"}`}
            >
              {isTodayBlocked ? "00:00:00" : workingHours}
            </div>

            <div className="space-y-4 mb-10 px-1">
              <div className="flex justify-between text-[11px] font-bold uppercase tracking-widest">
                <span className="text-slate-400">Shift Progress</span>
                <span className="text-indigo-600">{displayProgress}%</span>
              </div>
              <div className="h-3 w-full bg-slate-100 rounded-full p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-1000"
                  style={{ width: `${displayProgress}%` }}
                />
              </div>
            </div>

            <div
              className={`mb-10 p-6 rounded-[28px] border-2 flex items-center gap-5 transition-colors ${isTodayBlocked ? "bg-rose-50 border-rose-100" : isCheckedIn ? "bg-emerald-50/40 border-emerald-100" : shiftEnded ? "bg-indigo-50/40 border-indigo-100" : "bg-slate-50 border-slate-100"}`}
            >
              <div className="w-11 h-11 rounded-full flex items-center justify-center bg-white shadow-sm">
                {isTodayBlocked ? (
                  <AlertTriangle size={20} className="text-rose-500" />
                ) : isCheckedIn ? (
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
                {isTodayBlocked ? (
                  <>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 mb-0.5">
                      Status
                    </span>
                    <span className="text-sm font-bold text-slate-800">
                      Attendance Unavailable
                    </span>
                  </>
                ) : isCheckedIn ? (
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
                      {formatSmartTime(history[0]?.rawMinutes || 0)}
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
                disabled={
                  isCheckedIn || shiftEnded || isLoading || isTodayBlocked
                }
                className={`cursor-pointer group py-4 rounded-[22px] font-bold text-[11px] uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all duration-300 ${!isCheckedIn && !shiftEnded && !isTodayBlocked ? "bg-emerald-500 text-white shadow-xl shadow-emerald-200" : "bg-slate-50 text-slate-300 cursor-not-allowed"}`}
              >
                <LogIn size={18} /> Check In
              </button>
              <button
                onClick={handleCheckOut}
                disabled={
                  !isCheckedIn || shiftEnded || isLoading || isTodayBlocked
                }
                className={`cursor-pointer group py-4 rounded-[22px] font-bold text-[11px] uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all duration-300 ${isCheckedIn && !shiftEnded && !isTodayBlocked ? "bg-indigo-600 text-white shadow-xl shadow-indigo-200" : "bg-slate-50 text-slate-300 cursor-not-allowed"}`}
              >
                <LogOut size={18} /> Check Out
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="bg-white p-8 rounded-[48px] border border-slate-100 shadow-[0_20px_60px_rgb(0,0,0,0.03)] flex flex-col h-[760px]">
            <div className="flex flex-col gap-6 mb-8">
              <div className="flex items-center justify-between">
                <div className="flex p-1.5 bg-slate-50 rounded-[22px]">
                  <button
                    onClick={() => setActiveTab("activity")}
                    className={`cursor-pointer px-6 py-3 rounded-[18px] text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === "activity" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-400"}`}
                  >
                    Activity
                  </button>
                  <button
                    onClick={() => setActiveTab("regularization")}
                    className={`cursor-pointer px-6 py-3 rounded-[18px] text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === "regularization" ? "bg-white text-amber-600 shadow-sm" : "text-slate-400"}`}
                  >
                    Regularization
                  </button>
                </div>
              </div>
              <div className="flex items-center bg-slate-50/80 p-2 rounded-[24px] border border-slate-100 gap-2">
                <div className="flex-1 flex items-center px-4 py-2 bg-white rounded-[18px] shadow-sm border border-slate-50">
                  <Calendar size={16} className="text-indigo-500 mr-3" />
                  <div className="flex flex-col flex-1">
                    <span className="text-[8px] font-black uppercase text-slate-400 leading-none mb-1">
                      From Date
                    </span>
                    <input
                      type="date"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      className="text-[12px] font-bold text-slate-700 outline-none bg-transparent w-full cursor-pointer"
                    />
                  </div>
                </div>
                <div className="h-8 w-[1px] bg-slate-200" />
                <div className="flex-1 flex items-center px-4 py-2 bg-white rounded-[18px] shadow-sm border border-slate-50">
                  <div className="flex flex-col flex-1">
                    <span className="text-[8px] font-black uppercase text-slate-400 leading-none mb-1">
                      To Date
                    </span>
                    <input
                      type="date"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                      className="text-[12px] font-bold text-slate-700 outline-none bg-transparent w-full cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-grow overflow-y-auto pr-3 space-y-4 hide-scrollbar">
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
                    const isLate = h.type === "late";
                    const isOnLeave = h.type === "onleave"; // New check

                    return (
                      <div
                        key={i}
                        className={`p-5 rounded-[24px] border-2 transition-all duration-300 flex items-center justify-between shadow-sm 
                        ${
                          isPresent
                            ? "bg-emerald-50/50 border-emerald-100/60"
                            : isAbsent
                              ? "bg-rose-50/50 border-rose-100/60"
                              : isOnLeave
                                ? "bg-blue-50/50 border-blue-100/60"
                                : isHalfDay
                                  ? "bg-amber-50/50 border-amber-100/60"
                                  : "bg-orange-50/50 border-orange-100/60"
                        }`}
                      >
                        <div className="flex items-center gap-5">
                          <div
                            className={`w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-sm 
                            ${isPresent ? "text-emerald-500" : isAbsent ? "text-rose-500" : isOnLeave ? "text-blue-500" : "text-amber-500"}`}
                          >
                            {isAbsent ? (
                              <XCircle size={20} />
                            ) : isOnLeave ? (
                              <Coffee size={20} />
                            ) : isHalfDay ? (
                              <Clock size={20} />
                            ) : (
                              <CheckCircle2 size={20} />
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
                          {h.hours && (
                            <span className="text-[13px] font-black text-slate-700 tabular-nums">
                              {h.hours}
                            </span>
                          )}
                          <span
                            className={`min-w-[100px] text-center py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border bg-white shadow-sm 
                            ${
                              isPresent
                                ? "text-emerald-600 border-emerald-100"
                                : isAbsent
                                  ? "text-rose-600 border-rose-100"
                                  : isOnLeave
                                    ? "text-blue-600 border-blue-100"
                                    : isHalfDay
                                      ? "text-amber-600 border-amber-100"
                                      : "text-orange-600 border-orange-100"
                            }`}
                          >
                            {h.status}
                          </span>
                          <ChevronRight size={18} className="text-slate-300" />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex flex-col items-center justify-center h-full py-20 text-slate-400 gap-3">
                    <Calendar size={48} />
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
                        className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-2.5 mb-3"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <h6 className="text-[13px] font-bold text-slate-800 leading-tight">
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
                            <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider mt-0.5">
                              {req.correctioncategory || req.type} Correction
                            </p>
                          </div>
                          <span
                            className={`px-3 py-1 text-[9px] font-black uppercase tracking-widest rounded-lg border ${req.status === "Approved" ? "bg-emerald-50 text-emerald-600 border-emerald-100" : req.status === "Rejected" ? "bg-rose-50 text-rose-600 border-rose-100" : "bg-amber-50 text-amber-600 border-amber-100"}`}
                          >
                            {req.status}
                          </span>
                        </div>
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
