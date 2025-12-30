"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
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
  const [decimalHours, setDecimalHours] = useState("0 hours");
  const [progress, setProgress] = useState(0);
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState(null);
  const [checkOutTime, setCheckOutTime] = useState(null);
  const [shiftEnded, setShiftEnded] = useState(false);
  const [userProfile, setUserProfile] = useState({ fullName: "", jd: "" });

  // Tab & Popup States
  const [activeTab, setActiveTab] = useState("activity");
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [showToast, setShowToast] = useState(false);

  // FORM STATES
  const [regDate, setRegDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [correctionType, setCorrectionType] = useState("in");
  const [actualIn, setActualIn] = useState("09:00");
  const [actualOut, setActualOut] = useState("18:00");
  const [reason, setReason] = useState("");
  const [regRequests, setRegRequests] = useState([]);

  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const popupRef = useRef(null);

  const [permissions, setPermissions] = useState({
    adminPanel: false,
  });

  // ✅ Fetch and set permissions from userAccess
  useEffect(() => {
    const accessData = JSON.parse(localStorage.getItem("userAccess") || "{}");
    const formAccess = accessData.formAccess || [];

    const activeFormId = localStorage.getItem("activeForm");

    // ✅ Extract userId from accessData
    if (accessData.userId) {
      //
    } else {
      console.warn("⚠️ No userId found in userAccess data.");
    }

    if (!activeFormId || formAccess.length === 0) {
      console.warn("⚠️ No form access data found for this user.");
      return;
    }

    const currentForm = formAccess.find(
      (f) => String(f.formId) === String(activeFormId)
    );

    if (currentForm) {
      if (currentForm.fullAccess) {
        setPermissions({
          adminPanel: true,
        });
      } else if (currentForm.partialAccess?.enabled) {
        const perms = currentForm.partialAccess.permissions || {};
        setPermissions({
          adminPanel: perms.adminPanel || false,
        });
      } else {
        setPermissions({
          adminPanel: false,
        });
      }
    } else {
      console.warn("⚠️ No matching form access found.");
    }
  }, []);

  // Example usage
  const canApplyadminPanel = permissions.adminPanel;

  // ✅ FIXED HELPER: Standardized for both files (e.g. 4.5 hours)
  const formatSmartTime = (totalMinutes) => {
    if (!totalMinutes || totalMinutes <= 0) return "0 hours";
    if (totalMinutes < 60) {
      return `${Math.round(totalMinutes)} mins`;
    } else {
      const hrs = Number((totalMinutes / 60).toFixed(1));
      return `${hrs} ${hrs === 1 ? "hour" : "hours"}`;
    }
  };

  const initialize = useCallback(async () => {
    const storedId = localStorage.getItem("loginID");
    if (!storedId) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const { timestamp } = await getServerTime();
      setServerOffset(timestamp - Date.now());

      const response = await fetch(`/api/attendance/status?userId=${storedId}`);
      const data = await response.json();

      if (response.ok) {
        setUserProfile(data.profile);

        if (data.today && data.today.recordStatus === 1) {
          setCheckInTime(new Date(data.today.checkIn));
          setIsCheckedIn(true);
          setShiftEnded(false);
        } else if (data.today && data.today.recordStatus === 2) {
          setCheckInTime(new Date(data.today.checkIn));
          setCheckOutTime(new Date(data.today.checkOut));
          setDecimalHours(formatSmartTime(data.today.totalHours));

          const totalMins = data.today.totalHours || 0;
          const h = Math.floor(totalMins / 60);
          const m = Math.floor(totalMins % 60);
          setWorkingHours(
            `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`
          );

          setIsCheckedIn(false);
          setShiftEnded(true);
          setProgress(100);
        } else {
          setIsCheckedIn(false);
          setShiftEnded(false);
          setWorkingHours("00:00:00");
          setDecimalHours("0 hours");
          setProgress(0);
        }

        const formattedHistory = data.history.map((record) => ({
          date: new Date(record.date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          time: record.checkIn
            ? `${new Date(record.checkIn).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              })} — ${
                record.checkOut
                  ? new Date(record.checkOut).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true,
                    })
                  : "Active"
              }`
            : "---",
          hours: record.totalHours
            ? formatSmartTime(record.totalHours)
            : "0 hours",
          rawMinutes: record.totalHours || 0,
          status: record.status || "Present",
          type:
            record.status?.toLowerCase() === "absent" ? "absent" : "present",
        }));
        setHistory(formattedHistory);

        if (data.regularization) {
          const formattedRegs = data.regularization.map((reg) => ({
            id: reg._id,
            date: new Date(reg.regularizationdate).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            }),
            type:
              reg.correctioncategory === "both"
                ? "Both"
                : reg.correctioncategory === "in"
                ? "Check-In"
                : "Check-Out",
            status: reg.status || "Pending",
            description: reg.description || "",
          }));
          setRegRequests(formattedRegs);
        }
      }
    } catch (e) {
      console.error("Initialization error:", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    initialize();
    const handleClickOutside = (e) => {
      if (popupRef.current && !popupRef.current.contains(e.target)) {
        setIsPopupOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [initialize, isAdminMode]);

  useEffect(() => {
    const interval = setInterval(() => {
      const nowPkt = new Date(Date.now() + serverOffset);
      setPktTime(nowPkt);

      if (isCheckedIn && checkInTime && !shiftEnded) {
        const diffMs = nowPkt.getTime() - checkInTime.getTime();
        const diffMins = diffMs / 60000;

        const h = Math.floor(diffMs / 3600000);
        const m = Math.floor((diffMs % 3600000) / 60000);
        const s = Math.floor((diffMs % 60000) / 1000);

        setWorkingHours(
          `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(
            s
          ).padStart(2, "0")}`
        );
        setDecimalHours(formatSmartTime(diffMins));
        setProgress(Math.min((diffMs / 3600000 / 9) * 100, 100).toFixed(1));
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [serverOffset, isCheckedIn, checkInTime, shiftEnded]);

  const handleSubmitRequest = async () => {
    const storedId = localStorage.getItem("loginID");
    if (!reason.trim()) {
      alert("Please provide a reason for the correction.");
      return;
    }
    const payload = {
      userId: storedId,
      regularizationdate: regDate,
      correctioncategory: correctionType,
      actualin:
        correctionType === "in" || correctionType === "both" ? actualIn : null,
      actualout:
        correctionType === "out" || correctionType === "both"
          ? actualOut
          : null,
      description: reason,
    };
    try {
      const response = await fetch("/api/attendance/regularization", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        initialize();
        setIsPopupOpen(false);
        setReason("");
        setShowToast(true);
        setTimeout(() => setShowToast(false), 4000);
      } else {
        const result = await response.json();
        alert(result.error || "Failed to submit request");
      }
    } catch (error) {
      console.error("Submission error:", error);
    }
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
        .glass-header {
          background: rgba(255, 255, 255, 0.8);
          backdrop-filter: blur(12px);
        }
      `}</style>

      {showToast && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-[250] animate-in slide-in-from-top-12 fade-in duration-500">
          <div className="bg-white/90 backdrop-blur-md text-emerald-700 px-8 py-4 rounded-[24px] shadow-lg border border-emerald-100 flex items-center gap-5">
            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-white shadow-lg">
              <CheckCircle2 size={22} strokeWidth={2} />
            </div>
            <div className="flex flex-col">
              <p className="text-[15px] font-semibold tracking-tight leading-none">
                Success!
              </p>
              <p className="text-[11px] font-medium text-emerald-600/80 uppercase tracking-widest mt-1 text-center">
                Request sent
              </p>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-[1600px] mx-auto space-y-10 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-8 mb-6 relative z-10">
          <div className="flex items-center gap-5">
            <div className="flex flex-col items-center justify-center w-14 h-16 bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border-t-4 border-t-blue-500 border border-slate-200/60">
              <span className="text-[10px] font-bold text-slate-400 uppercase">
                {pktTime.toLocaleDateString("en-GB", { month: "short" })}
              </span>
              <span className="text-2xl font-bold text-slate-700 leading-none">
                {pktTime.toLocaleDateString("en-GB", { day: "2-digit" })}
              </span>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-700 tracking-tight leading-tight">
                {pktTime.toLocaleDateString("en-GB", {
                  month: "long",
                  year: "numeric",
                })}
              </h2>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                Attendance Overview
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center glass-header py-4 px-12 rounded-[32px] border border-white shadow-xl shadow-slate-200/40">
            <p className="text-[10px] font-bold text-blue-500/80 uppercase tracking-[0.4em] mb-1.5">
              PKT Server Time
            </p>
            <div className="flex items-center gap-4">
              <span className="text-xs font-medium text-slate-400 italic">
                {pktTime.toLocaleDateString("en-GB", { weekday: "long" })}
              </span>
              <div className="h-4 w-[1px] bg-slate-200" />
              <span className="text-slate-700 font-semibold tabular-nums text-lg uppercase tracking-tight">
                {mainTime} <span className="text-blue-600">{amPm}</span>
              </span>
            </div>
          </div>

          <div
            className="flex justify-end items-center gap-3 relative"
            ref={popupRef}
          >
            {canApplyadminPanel && (
              <button
                onClick={() => setIsAdminMode(!isAdminMode)}
                className="flex items-center gap-2 bg-white border border-slate-200 px-6 py-3 rounded-xl text-slate-600 font-bold text-[11px] shadow-sm hover:bg-slate-50 transition-all uppercase tracking-wider"
              >
                {isAdminMode ? (
                  <ShieldCheck size={14} className="text-indigo-500" />
                ) : (
                  <User size={14} />
                )}
                <span>{isAdminMode ? "Employee Mode" : "Admin Mode"}</span>
              </button>
            )}
            {!isAdminMode && (
              <button
                disabled={isCheckedIn} // Disable if currently clocked in
                onClick={() => setIsPopupOpen(!isPopupOpen)}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-[11px] shadow-lg transition-all uppercase tracking-wider ${
                  isCheckedIn
                    ? "bg-slate-300 text-slate-500 cursor-not-allowed shadow-none" // Disabled Style
                    : "bg-indigo-600 text-white hover:bg-indigo-700" // Active Style
                }`}
              >
                <FileText size={14} />
                <span>
                  {isCheckedIn ? "Shift in Progress" : "Request Regularization"}
                </span>
              </button>
            )}

            {isPopupOpen && (
              <div className="absolute top-full right-0 mt-6 w-[440px] bg-emerald-50/90 backdrop-blur-xl rounded-[32px] shadow-2xl border border-emerald-100/50 p-8 z-[110] animate-in fade-in slide-in-from-top-6 duration-500">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-4">
                    <div className="w-11 h-11 bg-emerald-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-200">
                      <FileText size={22} />
                    </div>
                    <div>
                      <h3 className="text-[17px] font-bold text-slate-700 tracking-tight leading-none">
                        Regularization
                      </h3>
                      <p className="text-[10px] font-semibold text-emerald-600 uppercase tracking-widest mt-1.5">
                        Correction Request
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsPopupOpen(false)}
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-white/50 text-slate-400 hover:text-rose-500"
                  >
                    <X size={18} />
                  </button>
                </div>
                <div className="space-y-5 mt-8">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                      Select Date
                    </label>
                    <input
                      type="date"
                      value={regDate}
                      onChange={(e) => setRegDate(e.target.value)}
                      className="w-full px-5 py-4 bg-white/80 border border-emerald-100 rounded-[18px] text-[13px] font-semibold text-slate-600 outline-none shadow-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                      Category
                    </label>
                    <select
                      value={correctionType}
                      onChange={(e) => setCorrectionType(e.target.value)}
                      className="w-full px-5 py-4 bg-white/80 border border-emerald-100 rounded-[18px] text-[13px] font-semibold text-slate-600 outline-none shadow-sm appearance-none"
                    >
                      <option value="in">Missing Check-In</option>
                      <option value="out">Missing Check-Out</option>
                      <option value="both">Both</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    {(correctionType === "in" || correctionType === "both") && (
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                          Actual In
                        </label>
                        <input
                          type="time"
                          value={actualIn}
                          onChange={(e) => setActualIn(e.target.value)}
                          className="w-full px-5 py-4 bg-white/80 border border-emerald-100 rounded-[18px] text-[13px] font-semibold text-slate-600 shadow-sm"
                        />
                      </div>
                    )}
                    {(correctionType === "out" ||
                      correctionType === "both") && (
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                          Actual Out
                        </label>
                        <input
                          type="time"
                          value={actualOut}
                          onChange={(e) => setActualOut(e.target.value)}
                          className="w-full px-5 py-4 bg-white/80 border border-emerald-100 rounded-[18px] text-[13px] font-semibold text-slate-600 shadow-sm"
                        />
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">
                      Reason
                    </label>
                    <textarea
                      placeholder="Briefly explain..."
                      className="w-full p-5 bg-white/80 border border-emerald-100 rounded-[22px] text-[13px] font-medium h-24 resize-none outline-none shadow-sm"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </div>
                  <button
                    onClick={handleSubmitRequest}
                    className="w-full py-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-[20px] font-bold text-[12px] uppercase tracking-[0.2em] shadow-lg shadow-emerald-200"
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
            userProfile={userProfile}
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
