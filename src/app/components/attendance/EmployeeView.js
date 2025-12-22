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
  History,
  RefreshCw,
  ChevronRight,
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
}) {
  
  const fetchRecords = useCallback(() => {
    setIsLoading(true);
    setTimeout(() => {
      const mockRecords = Array.from({ length: 28 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (i + 1));
        const isAbsent = Math.random() > 0.85;
        return {
          id: i,
          date: date.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          time: isAbsent ? "---" : "09:00:00 am — 06:08:00 pm",
          hours: isAbsent ? "" : "9.1h",
          status: isAbsent ? "Absent" : "Present",
          type: isAbsent ? "absent" : "present",
        };
      });
      setHistory(mockRecords);
      setIsLoading(false);
    }, 800);
  }, [setIsLoading, setHistory]);

  useEffect(() => {
    if (history.length === 0) {
      fetchRecords();
    }
  }, [fetchRecords, history.length]);

  const handleCheckIn = async () => {
    const { timestamp } = await getServerTime();
    setCheckInTime(new Date(timestamp));
    setCheckOutTime(null);
    setIsCheckedIn(true);
    setShiftEnded(false);
    setWorkingHours("00:00:00");
  };

  const handleCheckOut = async () => {
    const { timestamp } = await getServerTime();
    setCheckOutTime(new Date(timestamp));
    setShiftEnded(true);
    setIsCheckedIn(false);
  };

  return (
    <div className="space-y-10">
      {/* TOP STATS CARDS - Permanent Soft Colors */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
        {[
          { label: "Present", val: "22", icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50/60", border: "border-emerald-100" },
          { label: "Absent", val: "4", icon: XCircle, color: "text-rose-600", bg: "bg-rose-50/60", border: "border-rose-100" },
          { label: "Half Days", val: "0", icon: Clock, color: "text-amber-600", bg: "bg-amber-50/60", border: "border-amber-100" },
          { label: "Late", val: "2", icon: AlertTriangle, color: "text-orange-600", bg: "bg-orange-50/60", border: "border-orange-100" },
          { label: "Total Hours", val: "198", suffix: "hrs", icon: TrendingUp, color: "text-indigo-600", bg: "bg-indigo-50/60", border: "border-indigo-100" },
        ].map((s, i) => (
          <div key={i} className={`flex flex-col items-center p-6 rounded-[28px] border-2 shadow-sm transition-all duration-300 hover:shadow-md ${s.bg} ${s.border}`}>
            <div className={`w-12 h-12 rounded-2xl bg-white flex items-center justify-center ${s.color} mb-4 shadow-sm`}>
              <s.icon size={22} strokeWidth={2.5} />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-slate-800 tracking-tight leading-none">{s.val}</span>
              {s.suffix && <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">{s.suffix}</span>}
            </div>
            <p className="text-[10px] font-bold text-slate-500 mt-2 uppercase tracking-[0.15em]">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* TIMER COLUMN */}
        <div className="lg:col-span-5 space-y-8">
          <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm flex items-center gap-5">
            <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg shadow-indigo-100">
              AH
            </div>
            <div>
              <h4 className="text-xl font-bold text-slate-800 leading-tight tracking-tight">
                Ahmed Hassan
              </h4>
              <p className="text-[11px] font-semibold text-indigo-500/70 mt-0.5 uppercase tracking-wider">
                Engineering • Software Architecture
              </p>
            </div>
          </div>

          <div className="bg-white p-10 rounded-[48px] border border-slate-100 shadow-[0_20px_60px_rgb(0,0,0,0.03)] relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50/40 blur-3xl -z-10 rounded-full translate-x-10 -translate-y-10" />

            <div className="flex items-start gap-4 mb-12">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${isCheckedIn ? "bg-emerald-50 text-emerald-600 shadow-sm" : "bg-slate-50 text-slate-300"}`}>
                {isCheckedIn ? <CircleDot size={24} className="animate-pulse" /> : <Clock size={24} />}
              </div>
              <div>
                <h5 className="text-base font-bold text-slate-800 tracking-tight">
                  {isCheckedIn ? "Time Tracking Active" : "Session Inactive"}
                </h5>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                  {isCheckedIn ? "Recording your work hours" : "Please check in to start"}
                </p>
              </div>
            </div>

            <div className={`timer-font text-[88px] font-bold tracking-tighter tabular-nums leading-none mb-12 flex justify-center ${
              isCheckedIn ? "text-slate-800" : "text-slate-200"
            }`}>
              {workingHours}
            </div>

            <div className="space-y-4 mb-10 px-1">
              <div className="flex justify-between text-[11px] font-bold uppercase tracking-widest">
                <span className="text-slate-400">Shift Progress</span>
                <span className="text-indigo-600">{progress}%</span>
              </div>
              <div className="h-3 w-full bg-slate-100 rounded-full p-0.5">
                <div className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-1000" style={{ width: `${progress}%` }} />
              </div>
            </div>

            <div className={`mb-10 p-6 rounded-[28px] border-2 flex items-center gap-5 transition-colors ${
              isCheckedIn ? "bg-emerald-50/40 border-emerald-100" : 
              shiftEnded ? "bg-indigo-50/40 border-indigo-100" : "bg-slate-50 border-slate-100"
            }`}>
              <div className="w-11 h-11 rounded-full flex items-center justify-center bg-white shadow-sm">
                {isCheckedIn ? <CircleDot size={20} className="text-emerald-500 animate-pulse" /> : shiftEnded ? <CheckCircle2 size={20} className="text-indigo-500" /> : <XCircle size={20} className="text-slate-300" />}
              </div>
              <div className="flex flex-col">
                {isCheckedIn ? (
                  <>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 mb-0.5">Punch-In at</span>
                    <span className="text-sm font-bold text-slate-800">{checkInTime?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}</span>
                  </>
                ) : shiftEnded ? (
                  <>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 mb-0.5">Total Duration</span>
                    <span className="text-sm font-bold text-slate-800">{decimalHours} hrs Today</span>
                  </>
                ) : (
                  <span className="text-[11px] font-semibold text-slate-400 italic">No activity recorded today</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <button onClick={handleCheckIn} disabled={isCheckedIn} className={`group py-4 rounded-[22px] font-bold text-[11px] uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all duration-300 ${
                !isCheckedIn ? "bg-emerald-500 text-white shadow-xl shadow-emerald-200 active:scale-95" : "bg-slate-50 text-slate-300 cursor-not-allowed"
              }`}>
                <LogIn size={18} /> Check In
              </button>
              <button onClick={handleCheckOut} disabled={!isCheckedIn} className={`group py-4 rounded-[22px] font-bold text-[11px] uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all duration-300 ${
                isCheckedIn ? "bg-indigo-600 text-white shadow-xl shadow-indigo-200 active:scale-95" : "bg-slate-50 text-slate-300 cursor-not-allowed"
              }`}>
                <LogOut size={18} /> Check Out
              </button>
            </div>
          </div>
        </div>

        {/* ACTIVITY COLUMN - Permanent Row Colors */}
        <div className="lg:col-span-7">
          <div className="bg-white p-8 rounded-[48px] border border-slate-100 shadow-[0_20px_60px_rgb(0,0,0,0.03)] flex flex-col h-[760px]">
            <div className="flex items-center justify-between mb-10">
              <div className="flex p-1.5 bg-slate-50 rounded-[22px]">
                <button onClick={() => setActiveTab("activity")} className={`px-6 py-3 rounded-[18px] text-[10px] font-bold uppercase tracking-widest transition-all ${
                  activeTab === "activity" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-400"
                }`}>
                  Activity
                </button>
                <button onClick={() => setActiveTab("regularization")} className={`px-6 py-3 rounded-[18px] text-[10px] font-bold uppercase tracking-widest transition-all ${
                  activeTab === "regularization" ? "bg-white text-amber-600 shadow-sm" : "text-slate-400"
                }`}>
                  Regularization
                </button>
              </div>
              <button onClick={fetchRecords} className="w-12 h-12 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-indigo-600 transition-all">
                <RefreshCw size={18} className={isLoading ? "animate-spin text-indigo-500" : ""} />
              </button>
            </div>

            <div className="flex-grow overflow-y-auto pr-3 space-y-4 hide-scrollbar">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center h-full gap-4">
                  <div className="w-10 h-10 border-4 border-slate-100 border-t-indigo-500 rounded-full animate-spin" />
                </div>
              ) : activeTab === "activity" ? (
                history.map((h, i) => (
                  <div key={i} className={`p-5 rounded-[24px] border-2 transition-all duration-300 flex items-center justify-between shadow-sm ${
                    h.type === "present" ? "bg-emerald-50/50 border-emerald-100/60" : "bg-rose-50/50 border-rose-100/60"
                  }`}>
                    <div className="flex items-center gap-5">
                      <div className={`w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-sm ${h.type === "present" ? "text-emerald-500" : "text-rose-500"}`}>
                        {h.type === "present" ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
                      </div>
                      <div>
                        <h6 className="text-[14px] font-bold text-slate-800 tracking-tight">{h.date}</h6>
                        <p className="text-[11px] font-semibold text-slate-500 mt-0.5">{h.time}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-8">
                      {h.hours && <span className="text-[13px] font-black text-slate-700 tabular-nums">{h.hours}</span>}
                      <span className={`min-w-[90px] text-center py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border bg-white shadow-sm ${
                        h.type === "present" ? "text-emerald-600 border-emerald-100" : "text-rose-600 border-rose-100"
                      }`}>{h.status}</span>
                      <ChevronRight size={18} className="text-slate-300" />
                    </div>
                  </div>
                ))
              ) : (
                regRequests.map((req, i) => (
                  <div key={i} className="p-5 bg-amber-50/40 rounded-[24px] border-2 border-amber-100 transition-all flex items-center justify-between shadow-sm">
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-amber-500 shadow-sm border border-amber-50"><Clock size={20} /></div>
                      <div>
                        <h6 className="text-[14px] font-bold text-slate-800">{req.date}</h6>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mt-0.5">Correction: {req.type}</p>
                      </div>
                    </div>
                    <span className="px-5 py-2 bg-white text-amber-600 text-[10px] font-black uppercase tracking-widest rounded-xl border border-amber-100 shadow-sm">{req.status}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}