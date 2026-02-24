"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Info,
  Waves,
  Palmtree,
  Briefcase,
  Stethoscope,
  Heart,
  BookmarkCheck,
  XCircle,
  CheckCircle2,
  Clock,
  Loader2,
  CalendarOff,
  History,
  PartyPopper,
  ArrowLeft,
  Mail,
  FileText,
  Send,
  X,
  FileBarChart,
} from "lucide-react";

import LeaveBalanceView from "./LeaveBalanceView";
import LeaveRequestsView from "./LeaveRequestsView";

const LEAVE_CONFIG = {
  Sick: {
    color: "text-cyan-600",
    bg: "bg-cyan-50",
    accent: "bg-cyan-400",
    glow: "group-hover:shadow-cyan-100",
    icon: <Waves size={20} />,
  },
  Annual: {
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    accent: "bg-emerald-500",
    glow: "group-hover:shadow-emerald-100",
    icon: <Palmtree size={20} />,
  },
  Casual: {
    color: "text-amber-600",
    bg: "bg-amber-50",
    accent: "bg-amber-400",
    glow: "group-hover:shadow-amber-100",
    icon: <Briefcase size={20} />,
  },
  Medical: {
    color: "text-rose-600",
    bg: "bg-rose-50",
    accent: "bg-rose-500",
    glow: "group-hover:shadow-rose-100",
    icon: <Stethoscope size={20} />,
  },
  Holiday: {
    color: "text-indigo-600",
    bg: "bg-indigo-50",
    accent: "bg-indigo-400",
    glow: "group-hover:shadow-indigo-100",
    icon: <PartyPopper size={20} />,
  },
  Default: {
    color: "text-blue-600",
    bg: "bg-blue-50",
    accent: "bg-blue-500",
    glow: "group-hover:shadow-blue-100",
    icon: <Heart size={20} />,
  },
};

export default function LeaveManagement() {
  const [activeTab, setActiveTab] = useState("Leave Summary");
  const [isLoading, setIsLoading] = useState(true);
  const [isApplying, setIsApplying] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form States
  const todayDate = new Date().toISOString().split("T")[0];
  const [fromDate, setFromDate] = useState(todayDate);
  const [toDate, setToDate] = useState(todayDate);
  const [leaveBalances, setLeaveBalances] = useState([]);
  const [selectedLeaveType, setSelectedLeaveType] = useState("");
  const [teamEmail, setTeamEmail] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const fetchBalances = async () => {
      const loginID = localStorage.getItem("loginID");
      if (!loginID) return;

      try {
        const response = await fetch(
          `/api/leavebalance/customize?employeeId=${loginID}`,
        );
        const result = await response.json();
        if (result.success) {
          setLeaveBalances(result.data);
        }
      } catch (error) {
        console.error("Failed to fetch leave balances:", error);
      }
    };
    fetchBalances();
  }, []);

  const currentActiveBalance = useMemo(() => {
    const selected = leaveBalances.find(
      (b) => b.leavePolicyId === selectedLeaveType,
    );
    return selected ? selected.balance : 0;
  }, [selectedLeaveType, leaveBalances]);

  const dynamicRows = useMemo(() => {
    const start = new Date(fromDate);
    const end = new Date(toDate);
    const list = [];
    if (isNaN(start) || isNaN(end) || start > end) return [];

    let current = new Date(start);
    while (current <= end) {
      const dayName = current.toLocaleDateString("en-US", { weekday: "short" });
      const dateStr = current.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      const isWeekend = current.getDay() === 0 || current.getDay() === 6;

      list.push({
        display: `${dayName} ${dateStr}`,
        isWeekend,
        type: isWeekend ? "Weekend" : "Full Day",
      });
      current.setDate(current.getDate() + 1);
    }
    return list;
  }, [fromDate, toDate]);

  const calculatedDays = dynamicRows.filter((r) => !r.isWeekend).length;

  const handleSubmit = async () => {
    if (!selectedLeaveType) {
      alert("Please select a leave type");
      return;
    }

    const loginID = localStorage.getItem("loginID");
    if (!loginID) {
      alert("Employee ID not found. Please log in again.");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        employeeId: loginID,
        leavePolicyId: selectedLeaveType,
        fromDate,
        toDate,
        totalDays: calculatedDays,
        teamEmail,
        reason,
        details: dynamicRows,
      };

      const response = await fetch("/api/leaves/requestleave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (result.success) {
        alert("Leave request submitted successfully!");
        setIsApplying(false);
        // Reset fields
        setSelectedLeaveType("");
        setReason("");
        setTeamEmail("");
      } else {
        alert(result.error || "Failed to submit leave request");
      }
    } catch (error) {
      console.error("Submission error:", error);
      alert("An error occurred while submitting the request");
    } finally {
      setIsSubmitting(false);
    }
  };

  const leaveStats = [
    { type: "Sick", available: 15, booked: 4 },
    { type: "Annual", available: 20, booked: 2 },
    { type: "Casual", available: 10, booked: 1 },
    { type: "Medical", available: 5, booked: 0 },
  ];

  const upcomingLeaves = [
    {
      id: 1,
      date: "20-Feb-2026, Fri",
      toDate: "23-Feb-2026, Mon",
      type: "Sick",
      days: 3,
    },
    {
      id: 2,
      date: "23-Mar-2026, Mon",
      toDate: "23-Mar-2026, Mon",
      type: "Holiday",
      days: 1,
    },
    {
      id: 3,
      date: "10-Apr-2026, Fri",
      toDate: "15-Apr-2026, Wed",
      type: "Annual",
      days: 5,
    },
  ];

  const pastLeaves = [];

  const getConfig = (type) => LEAVE_CONFIG[type] || LEAVE_CONFIG.Default;

  const EmptyState = ({ icon: Icon, title, subtitle }) => (
    <div className="flex flex-col items-center justify-center py-16 px-4 bg-white border border-slate-100 rounded-[28px] shadow-sm animate-in fade-in zoom-in-95 duration-500">
      <div className="relative mb-6">
        <div className="absolute inset-0 bg-slate-50 rounded-full scale-[1.7] opacity-60"></div>
        <div className="relative z-10 p-5 bg-white border border-slate-100 rounded-2xl shadow-sm text-slate-300">
          <Icon size={32} strokeWidth={1.5} />
        </div>
        <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-blue-500 rounded-full border-2 border-white"></div>
      </div>
      <h4 className="text-[16px] font-bold text-slate-700 mb-1 tracking-tight">
        {title}
      </h4>
      <p className="text-[13px] font-medium text-slate-400 text-center max-w-[280px]">
        {subtitle}
      </p>
    </div>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f1f2f4] flex items-center justify-center p-6">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-blue-100 animate-ping opacity-25"></div>
            <div className="relative bg-white p-6 rounded-full shadow-xl border border-blue-50">
              <Loader2 size={48} className="text-[#1E90FF] animate-spin" />
            </div>
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-800 tracking-tight">
              Fetching Applications
            </h2>
            <p className="text-slate-400 text-sm font-medium">
              Please wait while we sync your leave data...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isApplying) {
    return (
      <div className="min-h-screen bg-[#f1f2f4] p-3 md:p-6 lg:p-10 font-sans antialiased animate-in slide-in-from-bottom duration-500">
        <style
          dangerouslySetInnerHTML={{
            __html: `
          input[type="date"]::-webkit-calendar-picker-indicator {
            background: transparent;
            bottom: 0;
            color: transparent;
            cursor: pointer;
            height: auto;
            left: 0;
            position: absolute;
            right: 0;
            top: 0;
            width: auto;
          }
        `,
          }}
        />

        <div className="max-w-[1400px] mx-auto bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col min-h-[90vh] overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsApplying(false)}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors"
              >
                <ArrowLeft size={20} />
              </button>
              <h2 className="text-xl font-bold text-slate-800 tracking-tight">
                Apply Leave
              </h2>
            </div>
            <button
              onClick={() => setIsApplying(false)}
              className="p-2 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-full transition-all"
            >
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 flex flex-col lg:flex-row bg-[#F8FAFC]">
            <div className="flex-1 p-6 md:p-10 space-y-8 overflow-y-auto max-h-[calc(100vh-200px)]">
              <div className="space-y-3">
                <label className="text-[13px] font-bold text-slate-700 ml-1">
                  Leave type <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={selectedLeaveType}
                    onChange={(e) => setSelectedLeaveType(e.target.value)}
                    className="w-full pl-4 pr-10 py-3 bg-white border border-slate-200 rounded-xl text-[14px] text-slate-600 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none appearance-none shadow-sm transition-all"
                  >
                    <option value="" disabled>
                      Select leave type
                    </option>
                    {leaveBalances.map((item) => (
                      <option key={item._id} value={item.leavePolicyId}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                  <ChevronRight
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 rotate-90"
                    size={16}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[13px] font-bold text-slate-700 ml-1">
                  Date <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="relative flex items-center bg-white border border-slate-200 rounded-xl p-3 shadow-sm group focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-all">
                    <input
                      type="date"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      className="w-full outline-none text-[14px] text-slate-600 bg-transparent relative z-10"
                    />
                    <Calendar
                      size={18}
                      className="text-slate-300 group-hover:text-blue-500 transition-colors pointer-events-none"
                    />
                  </div>
                  <div className="relative flex items-center bg-white border border-slate-200 rounded-xl p-3 shadow-sm group focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-all">
                    <input
                      type="date"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                      className="w-full outline-none text-[14px] text-slate-600 bg-transparent relative z-10"
                    />
                    <Calendar
                      size={18}
                      className="text-slate-300 group-hover:text-blue-500 transition-colors pointer-events-none"
                    />
                  </div>
                </div>

                <div className="mt-4 border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-sm">
                  {dynamicRows.map((row, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-4 border-b last:border-0 border-slate-50 hover:bg-slate-50/50 transition-colors"
                    >
                      <span
                        className={`text-[13px] font-medium ${row.isWeekend ? "text-slate-400 italic" : "text-slate-600"}`}
                      >
                        {row.display}
                      </span>
                      <select
                        disabled={row.isWeekend}
                        className="text-[13px] font-bold text-slate-700 bg-slate-100/50 px-3 py-1.5 rounded-lg outline-none border border-transparent focus:border-blue-300"
                      >
                        <option>{row.type}</option>
                        {!row.isWeekend && <option>Half Day</option>}
                      </select>
                    </div>
                  ))}
                  <div className="bg-slate-50 p-4 flex justify-between items-center">
                    <span className="text-[13px] font-bold text-slate-500">
                      Total
                    </span>
                    <span className="text-[13px] font-bold text-blue-600">
                      {calculatedDays} Day(s)
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[13px] font-bold text-slate-700 ml-1">
                  Team Email ID
                </label>
                <div className="flex items-center bg-white border border-slate-200 rounded-xl p-3 shadow-sm focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-all">
                  <Mail size={18} className="text-slate-300 mr-3" />
                  <input
                    type="text"
                    placeholder="Enter team email"
                    value={teamEmail}
                    onChange={(e) => setTeamEmail(e.target.value)}
                    className="w-full outline-none text-[14px] text-slate-600 bg-transparent"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[13px] font-bold text-slate-700 ml-1">
                  Reason for leave
                </label>
                <div className="flex bg-white border border-slate-200 rounded-2xl p-4 shadow-sm focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-all">
                  <FileText size={18} className="text-slate-300 mr-3 mt-1" />
                  <textarea
                    rows="3"
                    placeholder="Explain your reason here..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full outline-none text-[14px] text-slate-600 bg-transparent resize-none"
                  ></textarea>
                </div>
              </div>
            </div>

            <div className="w-full lg:w-[380px] bg-white border-l border-slate-100 p-6 space-y-6">
              <div className="bg-blue-50/50 border border-blue-100 rounded-3xl p-6 space-y-4">
                <div className="flex justify-between items-center pb-2 border-b border-blue-100/50">
                  <span className="text-[13px] font-bold text-slate-700">
                    As on{" "}
                    <span className="font-medium text-slate-500">
                      {new Date(fromDate).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </span>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-tighter">
                    Day(s)
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[13px] text-slate-600">
                    Available balance
                  </span>
                  <span className="text-[15px] font-bold text-emerald-500">
                    {currentActiveBalance}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[13px] text-slate-600">
                    Current booking
                  </span>
                  <span className="text-[15px] font-bold text-slate-800">
                    {calculatedDays}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-blue-100/50">
                  <span className="text-[13px] font-bold text-blue-600">
                    Balance after current booking
                  </span>
                  <span className="text-[15px] font-black text-blue-600">
                    {currentActiveBalance - calculatedDays}
                  </span>
                </div>
              </div>

              <div className="bg-slate-50/50 border border-slate-100 rounded-3xl p-6 space-y-4">
                <div className="flex justify-between items-center pb-2 border-b border-slate-200/50">
                  <span className="text-[13px] font-bold text-slate-700">
                    As on{" "}
                    <span className="font-medium text-slate-500">
                      {(() => {
                        // Find the selected leave record to get its expirationDate
                        const selectedRecord = leaveBalances.find(
                          (item) => item.leavePolicyId === selectedLeaveType,
                        );

                        if (selectedRecord?.expirationDate) {
                          // Format the date as 31 Dec 2026
                          return new Date(
                            selectedRecord.expirationDate,
                          ).toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          });
                        }
                        return "End of Year"; // Fallback if no date is found
                      })()}
                    </span>
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[13px] text-slate-600">
                    Estimated balance
                  </span>
                  <span className="text-[15px] font-bold text-slate-800">
                    {currentActiveBalance - calculatedDays}
                  </span>
                </div>
              </div>

              <button className="w-full flex items-center justify-center gap-2 py-3 border-2 border-blue-100 text-blue-500 font-bold text-[13px] rounded-2xl hover:bg-blue-50 transition-all active:scale-[0.98]">
                <FileBarChart size={18} />
                View Leave Report
              </button>
            </div>
          </div>

          <div className="p-6 bg-white border-t border-slate-100 flex items-center justify-between">
            <button
              onClick={() => setIsApplying(false)}
              className="px-8 py-3 rounded-xl font-bold text-slate-400 hover:bg-slate-50 transition-all"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex items-center gap-2 bg-[#1E90FF] hover:bg-blue-600 text-white px-10 py-3 rounded-xl font-bold text-[14px] shadow-lg shadow-blue-100 transition-all active:scale-95 disabled:opacity-70"
            >
              {isSubmitting ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={18} />
              )}
              {isSubmitting ? "Submitting..." : "Submit"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f1f2f4] p-3 md:p-8 font-sans antialiased animate-in fade-in duration-700">
      <div className="max-w-[1600px] mx-auto bg-white border border-slate-200 rounded-2xl md:rounded-[32px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden flex flex-col">
        <div className="px-4 md:px-10 pt-6 md:pt-8 space-y-6 bg-[#f4f7fa]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-center justify-start py-6">
              <div className="flex p-1 bg-slate-100/80 backdrop-blur-sm rounded-xl border border-slate-200/50">
                {["Leave Summary", "Leave Balance", "Leave Requests"].map(
                  (tab) => {
                    const isActive = activeTab === tab;
                    return (
                      <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`
            relative px-6 py-2 text-[13px] font-semibold transition-all duration-300 rounded-lg whitespace-nowrap
            ${
              isActive
                ? "bg-white text-blue-600 shadow-sm shadow-blue-500/10 ring-1 ring-slate-200"
                : "text-slate-500 hover:text-slate-700 hover:bg-white/50"
            }
          `}
                      >
                        {/* Subtle indicator dot for active tab */}
                        <div className="flex items-center gap-2">
                          {isActive && (
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                          )}
                          {tab}
                        </div>
                      </button>
                    );
                  },
                )}
              </div>
            </div>

            {(activeTab === "Leave Summary" ||
              activeTab === "Leave Requests") && (
              <div className="flex items-center justify-end gap-2 md:gap-3">
                <button
                  onClick={() => setIsApplying(true)}
                  className="bg-[#1E90FF] hover:bg-blue-600 text-white px-7 py-2.5 rounded-xl font-semibold text-[13px] shadow-md shadow-blue-100 transition-all active:scale-95 whitespace-nowrap"
                >
                  Apply Leave
                </button>
                <button className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-400 hover:bg-slate-50 shadow-sm">
                  <MoreHorizontal size={18} />
                </button>
              </div>
            )}
          </div>

          {activeTab === "Leave Summary" && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4 pb-6">
              <div className="flex flex-wrap items-center gap-5">
                <div className="flex items-center gap-2">
                  <BookmarkCheck size={16} className="text-blue-500" />
                  <span className="text-[12px] font-medium text-slate-500">
                    Leave booked:{" "}
                    <b className="text-slate-800 ml-0.5">4 day(s)</b>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <XCircle size={16} className="text-rose-500" />
                  <span className="text-[12px] font-medium text-slate-500">
                    Rejected: <b className="text-slate-800 ml-0.5">0</b>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-500" />
                  <span className="text-[12px] font-medium text-slate-500">
                    Approved: <b className="text-slate-800 ml-0.5">3</b>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-amber-500" />
                  <span className="text-[12px] font-medium text-slate-500">
                    Pending: <b className="text-slate-800 ml-0.5">1</b>
                  </span>
                </div>
              </div>
              <div className="hidden lg:block h-4 w-[1px] bg-slate-300 mx-2" />
              <div className="flex items-center bg-white border border-slate-200 rounded-xl px-2 py-1.5 shadow-sm">
                <button className="p-1 text-[#1E90FF] hover:bg-blue-50 rounded-lg">
                  <ChevronLeft size={18} strokeWidth={2.5} />
                </button>
                <div className="flex items-center gap-2 px-5 text-[13px] font-bold text-slate-700 border-x border-slate-100 mx-1">
                  <Calendar size={14} className="text-[#1E90FF]" />
                  <span>01-Jan-2026 - 31-Dec-2026</span>
                </div>
                <button className="p-1 text-[#1E90FF] hover:bg-blue-50 rounded-lg">
                  <ChevronRight size={18} strokeWidth={2.5} />
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex-1">
          {activeTab === "Leave Balance" ? (
            <LeaveBalanceView />
          ) : activeTab === "Leave Requests" ? (
            <LeaveRequestsView />
          ) : (
            <>
              <div className="px-4 md:px-10 py-6 md:py-10 bg-[#F8FAFC] border-b border-slate-100">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-6">
                  {leaveStats.map((stat, i) => {
                    const config = getConfig(stat.type);
                    return (
                      <div
                        key={i}
                        className={`group relative bg-white border border-slate-200/80 rounded-[24px] p-5 transition-all duration-500 hover:shadow-xl hover:-translate-y-1 ${config.glow}`}
                      >
                        <div className="flex flex-col gap-4">
                          <div className="flex justify-between items-start">
                            <div
                              className={`p-3 ${config.bg} ${config.color} rounded-2xl`}
                            >
                              {config.icon}
                            </div>
                            <Info size={15} className="text-slate-300" />
                          </div>
                          <div>
                            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                              {stat.type}
                            </h4>
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-3xl font-bold text-slate-800 tracking-tighter">
                                {stat.available}
                              </span>
                              <span className="text-[11px] font-semibold text-slate-400">
                                Available
                              </span>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between text-[10px] font-bold uppercase tracking-tight">
                              <span className="text-slate-400">
                                Used: {stat.booked}
                              </span>
                              <span className={config.color}>
                                Total: {stat.available + stat.booked}
                              </span>
                            </div>
                            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden shadow-inner">
                              <div
                                className={`h-full ${config.accent} transition-all duration-1000`}
                                style={{
                                  width: `${(stat.booked / (stat.available + stat.booked || 1)) * 100}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="px-4 md:px-10 py-8 md:py-12 space-y-10 bg-[#F8FAFC]">
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <h3 className="font-semibold text-slate-700 text-[17px] tracking-tight whitespace-nowrap">
                      Upcoming Leaves & Holidays
                    </h3>
                    <div className="h-[1px] flex-1 bg-slate-200/50" />
                  </div>
                  {upcomingLeaves.length > 0 ? (
                    <div className="bg-white border border-slate-200/60 rounded-[28px] overflow-hidden shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-500">
                      {upcomingLeaves.map((leave) => {
                        const config = getConfig(leave.type);
                        return (
                          <div
                            key={leave.id}
                            className="px-8 py-6 flex items-center justify-between hover:bg-slate-50/50 transition-all border-b last:border-0 border-slate-100 group"
                          >
                            <div className="flex items-center gap-14">
                              <div className="flex items-center gap-6 min-w-[320px]">
                                <span className="text-[14px] font-semibold text-slate-700 whitespace-nowrap">
                                  {leave.date}
                                </span>
                                <div className="flex items-center opacity-30 group-hover:opacity-100 transition-all">
                                  <div
                                    className={`w-10 h-[1.5px] ${config.accent}`}
                                  />
                                  <ChevronRight
                                    size={14}
                                    className={config.color}
                                  />
                                </div>
                                <span className="text-[14px] font-semibold text-slate-700 whitespace-nowrap">
                                  {leave.toDate}
                                </span>
                              </div>
                              <div className="flex items-center gap-3">
                                <div
                                  className={`size-2.5 rounded-full ${config.accent}`}
                                />
                                <span className="text-[13px] font-bold text-slate-600 uppercase tracking-tight">
                                  {leave.type}
                                </span>
                                <span className="text-slate-200 font-light">
                                  |
                                </span>
                                <span className="text-[13px] font-medium text-slate-400 italic">
                                  {leave.days} days
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <EmptyState
                      icon={CalendarOff}
                      title="Clear Schedule"
                      subtitle="You have no upcoming leaves or scheduled holidays for the next few months."
                    />
                  )}
                </div>

                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <h3 className="font-semibold text-slate-700 text-[17px] tracking-tight whitespace-nowrap">
                      Past Leaves & Holidays
                    </h3>
                    <div className="h-[1px] flex-1 bg-slate-200/50" />
                  </div>
                  {pastLeaves.length > 0 ? (
                    <div className="bg-white border border-slate-200/60 rounded-[28px] overflow-hidden shadow-sm" />
                  ) : (
                    <EmptyState
                      icon={History}
                      title="No History Yet"
                      subtitle="There are no past leave records found in your activity log for the current period."
                    />
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
