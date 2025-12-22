///app/components/attendance/timesheet.js

"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  ShieldCheck,
  User,
  FileText,
  X,
  CheckCircle2,
  Calendar,
  Clock,
  ChevronDown,
} from "lucide-react";
import { getServerTime } from "@/app/components/attendance/serverTime";
import EmployeeView from "@/app/components/attendance/EmployeeView";
import AdminView from "@/app/components/attendance/AdminView";

export default function ModernTimeSheet() {
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [serverOffset, setServerOffset] = useState(0);
  const [pktTime, setPktTime] = useState(new Date());

  // Shared States
  const [workingHours, setWorkingHours] = useState("00:00:00");
  const [decimalHours, setDecimalHours] = useState("0.00");
  const [progress, setProgress] = useState(0);
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState(null);
  const [checkOutTime, setCheckOutTime] = useState(null);
  const [shiftEnded, setShiftEnded] = useState(false);

  // Tab & Popup States
  const [activeTab, setActiveTab] = useState("activity");
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [showToast, setShowToast] = useState(false);

  // FORM STATES (The missed data logic)
  const [regDate, setRegDate] = useState("2025-12-19");
  const [correctionType, setCorrectionType] = useState(
    "Both (Check-In & Check-Out)"
  );
  const [actualIn, setActualIn] = useState("09:00");
  const [actualOut, setActualOut] = useState("18:00");
  const [reason, setReason] = useState("");
  const [regRequests, setRegRequests] = useState([
    { date: "19 Dec 2025", type: "Both", status: "Pending" },
  ]);

  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const popupRef = useRef(null);

  useEffect(() => {
    async function sync() {
      try {
        const { timestamp } = await getServerTime();
        setServerOffset(timestamp - Date.now());
      } catch (e) {
        console.error(e);
      }
    }
    sync();
    const handleClickOutside = (e) => {
      if (popupRef.current && !popupRef.current.contains(e.target))
        setIsPopupOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const nowPkt = new Date(Date.now() + serverOffset);
      setPktTime(nowPkt);
      if (isCheckedIn && checkInTime && !shiftEnded) {
        const diff = nowPkt.getTime() - checkInTime.getTime();
        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        setWorkingHours(
          `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(
            s
          ).padStart(2, "0")}`
        );
        setDecimalHours((diff / 3600000).toFixed(2));
        setProgress(Math.min((diff / 3600000 / 9) * 100, 100).toFixed(1));
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [serverOffset, isCheckedIn, checkInTime, shiftEnded]);

  const handleSubmitRequest = () => {
    const formattedDate = new Date(regDate).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const newReq = {
      date: formattedDate,
      type: correctionType.includes("Both")
        ? "Both"
        : correctionType.includes("Check-In")
        ? "In"
        : "Out",
      status: "Pending",
    };
    setRegRequests([newReq, ...regRequests]);
    setIsPopupOpen(false);
    setActiveTab("regularization");
    setReason("");
    setShowToast(true);
    setTimeout(() => setShowToast(false), 4000);
  };

  const timeString = pktTime.toLocaleTimeString("en-PK", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  const [mainTime, amPm] = timeString.split(" ");

  return (
    <div className="min-h-screen bg-[#F1F5F9] relative overflow-hidden antialiased p-6 lg:p-10 text-slate-600 tracking-tight">
      {/* BACKGROUND DECORATIVE SHAPES */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-400/10 blur-[120px] rounded-full animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-400/10 blur-[120px] rounded-full animate-pulse" />
      
      <style jsx global>{`
        @import url("https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@700&display=swap");
        body {
          font-family: "Inter", sans-serif;
        }
        .timer-font {
          font-family: "JetBrains Mono", monospace;
        }
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .glass-header {
          background: rgba(255, 255, 255, 0.8);
          backdrop-filter: blur(12px);
        }
      `}</style>

      {showToast && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-[250] animate-in slide-in-from-top-12 fade-in duration-500">
          <div className="bg-white/90 backdrop-blur-md text-emerald-700 px-8 py-4 rounded-[24px] shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-emerald-100 flex items-center gap-5">
            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
              <CheckCircle2 size={22} strokeWidth={2} />
            </div>
            <div className="flex flex-col">
              <p className="text-[15px] font-semibold tracking-tight leading-none">
                Success!
              </p>
              <p className="text-[11px] font-medium text-emerald-600/80 uppercase tracking-widest mt-1">
                Request sent successfully
              </p>
            </div>
            <button
              onClick={() => setShowToast(false)}
              className="ml-6 w-8 h-8 flex items-center justify-center rounded-full hover:bg-emerald-50 text-emerald-600 transition-all"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      <main className="max-w-[1600px] mx-auto space-y-10 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-8 mb-6 relative z-10">
          {/* DATE DISPLAY */}
          <div className="flex items-center gap-5">
            <div className="flex flex-col items-center justify-center w-14 h-16 bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border-t-4 border-t-blue-500 border border-slate-200/60">
              <span className="text-[10px] font-bold text-slate-400 uppercase">
                Dec
              </span>
              <span className="text-2xl font-bold text-slate-700 leading-none">
                19
              </span>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-700 tracking-tight leading-tight">
                December 2025
              </h2>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                Attendance Overview
              </p>
            </div>
          </div>

          {/* SERVER TIME */}
          <div className="flex flex-col items-center glass-header py-4 px-12 rounded-[32px] border border-white shadow-xl shadow-slate-200/40">
            <p className="text-[10px] font-bold text-blue-500/80 uppercase tracking-[0.4em] mb-1.5">
              PKT Server Time
            </p>
            <div className="flex items-center gap-4">
              <span className="text-xs font-medium text-slate-400 italic">
                Friday
              </span>
              <div className="h-4 w-[1px] bg-slate-200" />
              <span className="text-slate-700 font-semibold tabular-nums text-lg uppercase tracking-tight">
                {mainTime} <span className="text-blue-600">{amPm}</span>
              </span>
            </div>
          </div>

          {/* ACTION BUTTONS */}
          <div
            className="flex justify-end items-center gap-3 relative"
            ref={popupRef}
          >
            <button
              onClick={() => setIsAdminMode(!isAdminMode)}
              className="flex items-center gap-2 bg-white border border-slate-200 px-6 py-3 rounded-xl text-slate-600 font-bold text-[11px] shadow-sm hover:shadow-md hover:bg-slate-50 transition-all uppercase tracking-wider"
            >
              {isAdminMode ? <ShieldCheck size={14} className="text-indigo-500" /> : <User size={14} />}
              <span>{isAdminMode ? "Employee Mode" : "Admin Mode"}</span>
            </button>

            {!isAdminMode && (
              <button
                onClick={() => setIsPopupOpen(!isPopupOpen)}
                className="flex items-center gap-2 bg-indigo-600 px-6 py-3 rounded-xl text-white font-bold text-[11px] shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all uppercase tracking-wider"
              >
                <FileText size={14} />
                <span>Request Regularization</span>
              </button>
            )}

            {/* FULL REGULARIZATION POPUP */}
            {isPopupOpen && (
              <div className="absolute top-full right-0 mt-6 w-[440px] bg-white rounded-[32px] shadow-2xl border border-slate-100 p-8 z-[110] animate-in fade-in slide-in-from-top-6 duration-500">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-4">
                    <div className="w-11 h-11 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                      <FileText size={22} />
                    </div>
                    <div>
                      <h3 className="text-[17px] font-bold text-slate-700 tracking-tight leading-none">
                        Regularization
                      </h3>
                      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mt-1.5">
                        Attendance Correction
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsPopupOpen(false)}
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-50 text-slate-400 hover:text-rose-500 transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="space-y-5 mt-8">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                      Select Date
                    </label>
                    <div className="relative group">
                      <Calendar
                        size={16}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors z-10"
                      />
                      <input
                        type="date"
                        value={regDate}
                        onChange={(e) => setRegDate(e.target.value)}
                        className="w-full pl-11 pr-4 py-4 bg-slate-50/50 border border-slate-100 rounded-[18px] text-[13px] font-semibold text-slate-600 outline-none focus:bg-white focus:border-indigo-400 transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                      Correction Category
                    </label>
                    <div className="relative">
                      <select
                        value={correctionType}
                        onChange={(e) => setCorrectionType(e.target.value)}
                        className="w-full px-5 py-4 bg-white border border-slate-200 rounded-[18px] text-[13px] font-semibold text-slate-600 appearance-none outline-none focus:border-indigo-500 transition-all cursor-pointer"
                      >
                        <option>Both (Check-In & Check-Out)</option>
                        <option>Missing Check-In</option>
                        <option>Missing Check-Out</option>
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                        <ChevronDown size={18} />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {(correctionType.includes("Both") ||
                      correctionType.includes("Check-In")) && (
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                          Actual In
                        </label>
                        <input
                          type="time"
                          value={actualIn}
                          onChange={(e) => setActualIn(e.target.value)}
                          className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-[18px] text-[13px] font-semibold text-slate-600 outline-none focus:bg-white focus:border-indigo-500/40 transition-all"
                        />
                      </div>
                    )}
                    {(correctionType.includes("Both") ||
                      correctionType.includes("Check-Out")) && (
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                          Actual Out
                        </label>
                        <input
                          type="time"
                          value={actualOut}
                          onChange={(e) => setActualOut(e.target.value)}
                          className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-[18px] text-[13px] font-semibold text-slate-600 outline-none focus:bg-white focus:border-indigo-500/40 transition-all"
                        />
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                      Detailed Reason
                    </label>
                    <textarea
                      placeholder="Briefly explain the request..."
                      className="w-full p-5 bg-slate-50 border border-slate-100 rounded-[22px] text-[13px] font-medium text-slate-600 h-28 resize-none outline-none focus:bg-white focus:border-indigo-400 transition-all"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </div>

                  <button
                    onClick={handleSubmitRequest}
                    className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[20px] font-bold text-[12px] uppercase tracking-[0.2em] transition-all active:scale-[0.97] mt-2 shadow-lg shadow-indigo-100"
                  >
                    Submit Application
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {isAdminMode ? (
          <AdminView />
        ) : (
          <EmployeeView
            workingHours={workingHours}
            decimalHours={decimalHours}
            progress={progress}
            isCheckedIn={isCheckedIn}
            checkInTime={checkInTime}
            checkOutTime={checkOutTime}
            shiftEnded={shiftEnded}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            history={history}
            regRequests={regRequests}
            isLoading={isLoading}
            setHistory={setHistory}
            setIsLoading={setIsLoading}
            setCheckInTime={setCheckInTime}
            setCheckOutTime={setCheckOutTime}
            setIsCheckedIn={setIsCheckedIn}
            setShiftEnded={setShiftEnded}
            setWorkingHours={setWorkingHours}
          />
        )}
      </main>
    </div>
  );
}