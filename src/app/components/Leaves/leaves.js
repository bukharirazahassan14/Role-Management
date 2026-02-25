"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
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
  const [requests, setRequests] = useState([]);
  const [selectedLeaveType, setSelectedLeaveType] = useState("");
  const [teamEmail, setTeamEmail] = useState("");
  const [reason, setReason] = useState("");

  const fetchData = useCallback(async () => {
    const loginID = localStorage.getItem("loginID");
    if (!loginID) return;

    try {
      const [balRes, reqRes] = await Promise.all([
        fetch(`/api/leavebalance/customize?employeeId=${loginID}`),
        fetch(`/api/leaves/getrequests?employeeId=${loginID}`),
      ]);
      const balResult = await balRes.json();
      const reqResult = await reqRes.json();

      if (balResult.success) setLeaveBalances(balResult.data);
      if (reqResult.success) setRequests(reqResult.data);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Logic for Dynamic Cards (Upcoming and Past)
  const { upcomingLeaves, pastLeaves } = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const sorted = [...requests].sort(
      (a, b) => new Date(a.fromDate).getTime() - new Date(b.fromDate).getTime(),
    );

    return {
      upcomingLeaves: sorted.filter(
        (r) =>
          new Date(r.fromDate) >= now && r.status?.toLowerCase() !== "rejected",
      ),
      pastLeaves: sorted.filter((r) => new Date(r.fromDate) < now).reverse(),
    };
  }, [requests]);

  const currentActiveBalance = useMemo(() => {
    const selected = leaveBalances.find(
      (b) => b.leavePolicyId === selectedLeaveType,
    );
    if (!selected) return 0;

    const pendingDays = requests
      .filter(
        (r) =>
          r.leavePolicyId === selectedLeaveType &&
          r.status?.toLowerCase() === "pending",
      )
      .reduce((sum, r) => sum + (r.totalDays || 0), 0);

    return selected.balance - pendingDays;
  }, [selectedLeaveType, leaveBalances, requests]);

  const dynamicRows = useMemo(() => {
    const start = new Date(fromDate);
    const end = new Date(toDate);
    const list = [];
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end)
      return [];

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
    if (!selectedLeaveType) return alert("Please select a leave type");
    const loginID = localStorage.getItem("loginID");
    if (!loginID) return alert("Employee ID not found.");

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/leaves/requestleave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: loginID,
          leavePolicyId: selectedLeaveType,
          fromDate,
          toDate,
          totalDays: calculatedDays,
          teamEmail,
          reason,
          details: dynamicRows,
        }),
      });

      const result = await response.json();
      if (result.success) {
        setIsApplying(false);
        setSelectedLeaveType("");
        setReason("");
        setTeamEmail("");
        fetchData();
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const leaveStats = useMemo(() => {
    return leaveBalances.map((bal) => {
      const booked = requests
        .filter(
          (r) =>
            r.leavePolicyId === bal.leavePolicyId &&
            r.status?.toLowerCase() === "approved",
        )
        .reduce((sum, r) => sum + (r.totalDays || 0), 0);
      const pending = requests
        .filter(
          (r) =>
            r.leavePolicyId === bal.leavePolicyId &&
            r.status?.toLowerCase() === "pending",
        )
        .reduce((sum, r) => sum + (r.totalDays || 0), 0);
      return {
        type: bal.name,
        available: bal.balance - pending,
        booked,
        pending,
      };
    });
  }, [leaveBalances, requests]);

  const getConfig = (type) => LEAVE_CONFIG[type] || LEAVE_CONFIG.Default;

  const EmptyState = ({ icon: Icon, title, subtitle }) => (
    <div className="flex flex-col items-center justify-center py-16 px-4 bg-white border border-slate-100 rounded-[28px] shadow-sm">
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

  // PROVIDED LOADING SCREEN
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
            __html: `input[type="date"]::-webkit-calendar-picker-indicator { background: transparent; bottom: 0; color: transparent; cursor: pointer; height: auto; left: 0; position: absolute; right: 0; top: 0; width: auto; }`,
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
              {/* Form Fields Section */}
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
                      className="text-slate-300 pointer-events-none"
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
                      className="text-slate-300 pointer-events-none"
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

            {/* FULL RIGHT SIDE SUMMARY */}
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
                        const selectedRecord = leaveBalances.find(
                          (item) => item.leavePolicyId === selectedLeaveType,
                        );
                        return selectedRecord?.expirationDate
                          ? new Date(
                              selectedRecord.expirationDate,
                            ).toLocaleDateString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "31 Dec 2026";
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

              <button className="w-full flex items-center justify-center gap-2 py-3 border-2 border-blue-100 text-blue-500 font-bold text-[13px] rounded-2xl hover:bg-blue-50 transition-all">
                <FileBarChart size={18} /> View Leave Report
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
        {/* Header and Tabs Section */}
        <div className="px-4 md:px-10 pt-6 space-y-6 bg-gradient-to-br from-slate-50 via-white to-slate-100/60">
          {/* ================= HEADER ================= */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* -------- TABS (COMPACT) -------- */}
            <div className="flex p-1 bg-white border border-slate-200 rounded-xl shadow-sm">
              {["Leave Summary", "Leave Balance", "Leave Requests"].map(
                (tab) => {
                  const isActive = activeTab === tab;

                  return (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`relative px-5 py-2 text-[13px] font-semibold rounded-lg transition-all duration-200 whitespace-nowrap
              ${
                isActive
                  ? "bg-blue-50 text-blue-600"
                  : "text-slate-500 hover:text-slate-700"
              }`}
                    >
                      <div className="flex items-center gap-2">
                        {isActive && (
                          <span className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                        )}
                        {tab}
                      </div>
                    </button>
                  );
                },
              )}
            </div>

            {/* -------- ACTIONS -------- */}
            {(activeTab === "Leave Summary" ||
              activeTab === "Leave Requests") && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsApplying(true)}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-xl text-[13px] font-semibold shadow-sm transition active:scale-95"
                >
                  Apply Leave
                </button>

                <button className="p-2 bg-white border border-slate-200 rounded-xl text-slate-400 hover:bg-slate-50 shadow-sm transition">
                  <MoreHorizontal size={18} />
                </button>
              </div>
            )}
          </div>

          {/* ================= SUMMARY SECTION ================= */}
          {activeTab === "Leave Summary" && (
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
              {/* -------- KPI CARDS (COMPACT HEIGHT) -------- */}
              <div className="flex flex-wrap gap-3">
                {[
                  {
                    label: "Leave Booked",
                    value: `${requests
                      .filter((r) => r.status?.toLowerCase() === "approved")
                      .reduce((s, r) => s + (r.totalDays || 0), 0)} day(s)`,
                    icon: <BookmarkCheck size={16} className="text-blue-500" />,
                  },
                  {
                    label: "Rejected",
                    value: requests.filter(
                      (r) => r.status?.toLowerCase() === "rejected",
                    ).length,
                    icon: <XCircle size={16} className="text-rose-500" />,
                  },
                  {
                    label: "Approved",
                    value: requests.filter(
                      (r) => r.status?.toLowerCase() === "approved",
                    ).length,
                    icon: (
                      <CheckCircle2 size={16} className="text-emerald-500" />
                    ),
                  },
                  {
                    label: "Pending",
                    value: requests.filter(
                      (r) => r.status?.toLowerCase() === "pending",
                    ).length,
                    icon: <Clock size={16} className="text-amber-500" />,
                  },
                ].map((card, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-sm hover:shadow-md transition min-w-[170px]"
                  >
                    <div className="p-2 bg-slate-50 rounded-lg">
                      {card.icon}
                    </div>

                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        {card.label}
                      </p>
                      <p className="text-sm font-bold text-slate-800">
                        {card.value}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* -------- DATE SELECTOR (SMALLER) -------- */}
              <div className="flex items-center bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-sm">
                <button className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition">
                  <ChevronLeft size={16} strokeWidth={2.5} />
                </button>

                <div className="flex items-center gap-2 px-4 text-[13px] font-semibold text-slate-700 border-x border-slate-200">
                  <Calendar size={14} className="text-blue-600" />
                  <span>01-Jan-2026 - 31-Dec-2026</span>
                </div>

                <button className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition">
                  <ChevronRight size={16} strokeWidth={2.5} />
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
              {/* Stats Grid Section */}
              <div className="px-4 md:px-10 py-8 md:py-12 bg-gradient-to-br from-slate-50 to-slate-100 border-b border-slate-200/60">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-8">
                  {leaveStats.map((stat, i) => {
                    const config = getConfig(stat.type);
                    const total = stat.available + stat.booked + stat.pending;
                    const usedPercentage = (stat.booked / (total || 1)) * 100;

                    return (
                      <div
                        key={i}
                        className={`group relative overflow-hidden rounded-3xl bg-white/80 backdrop-blur-xl border border-white/40 shadow-[0_15px_40px_rgba(0,0,0,0.06)] hover:shadow-[0_25px_60px_rgba(0,0,0,0.12)] transition-all duration-500 hover:-translate-y-2`}
                      >
                        {/* Gradient Glow Top Line */}
                        <div
                          className={`absolute top-0 left-0 w-full h-1 ${config.accent}`}
                        />

                        {/* Floating Glow Background */}
                        <div
                          className={`absolute -top-10 -right-10 w-32 h-32 rounded-full ${config.bg} opacity-30 blur-3xl group-hover:scale-125 transition-all duration-700`}
                        />

                        <div className="relative p-6 flex flex-col gap-5">
                          {/* Icon & Info */}
                          <div className="flex justify-between items-start">
                            <div
                              className={`p-3 rounded-2xl ${config.bg} ${config.color} shadow-inner`}
                            >
                              {config.icon}
                            </div>
                            <Info
                              size={16}
                              className="text-slate-300 group-hover:text-slate-500 transition-colors duration-300"
                            />
                          </div>

                          {/* Title */}
                          <div>
                            <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.15em] mb-1">
                              {stat.type} Leave
                            </h4>

                            <div className="flex items-end gap-2">
                              <span className="text-4xl font-extrabold text-slate-800 tracking-tight leading-none">
                                {stat.available}
                              </span>
                              <span className="text-xs font-semibold text-slate-400 mb-1">
                                Days Available
                              </span>
                            </div>
                          </div>

                          {/* Stats Row */}
                          <div className="flex justify-between text-xs font-semibold text-slate-500">
                            <span>Used: {stat.booked}</span>
                            <span>Pending: {stat.pending}</span>
                          </div>

                          {/* Modern Progress Bar */}
                          <div className="relative w-full h-2 bg-slate-200/60 rounded-full overflow-hidden">
                            <div
                              className={`absolute left-0 top-0 h-full ${config.accent} rounded-full transition-all duration-1000 ease-out`}
                              style={{ width: `${usedPercentage}%` }}
                            />
                          </div>

                          {/* Footer Total */}
                          <div className="flex justify-end">
                            <span
                              className={`text-xs font-bold ${config.color}`}
                            >
                              Total: {total} Days
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* MODERN UPCOMING & PAST LEAVES SECTION */}
              <div className="px-4 md:px-10 py-10 space-y-12 bg-gradient-to-br from-slate-50 to-slate-100/60">
                {/* ================= UPCOMING ================= */}
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <h3 className="text-lg font-semibold text-slate-800 tracking-tight">
                      Upcoming Leaves & Holidays
                    </h3>
                    <div className="h-[1px] flex-1 bg-gradient-to-r from-slate-200 to-transparent" />
                  </div>

                  {upcomingLeaves.length > 0 ? (
                    <div className="bg-white/80 backdrop-blur-md border border-slate-200 rounded-3xl shadow-lg overflow-hidden">
                      <div className="max-h-[420px] overflow-y-auto custom-scroll">
                        {upcomingLeaves.map((leave) => {
                          const config = getConfig(leave.name || leave.type);

                          return (
                            <div
                              key={leave._id || leave.id}
                              className="px-8 py-6 flex items-center justify-between border-b last:border-0 border-slate-100 hover:bg-slate-50 transition-all duration-300 group"
                            >
                              <div className="flex items-center gap-14 w-full">
                                {/* Date Section */}
                                <div className="flex items-center gap-6 min-w-[340px]">
                                  <span className="text-sm font-semibold text-slate-700">
                                    {new Date(
                                      leave.fromDate,
                                    ).toLocaleDateString("en-GB", {
                                      day: "2-digit",
                                      month: "short",
                                      year: "numeric",
                                    })}
                                  </span>

                                  <div className="flex items-center gap-2 opacity-60 group-hover:opacity-100 transition">
                                    <div
                                      className={`w-12 h-[2px] rounded-full ${config.accent}`}
                                    />
                                    <ChevronRight
                                      size={18}
                                      className={config.color}
                                    />
                                  </div>

                                  <span className="text-sm font-semibold text-slate-700">
                                    {new Date(leave.toDate).toLocaleDateString(
                                      "en-GB",
                                      {
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                      },
                                    )}
                                  </span>
                                </div>

                                {/* Info Section */}
                                <div className="flex items-center gap-3">
                                  <div
                                    className={`w-3 h-3 rounded-full ${config.accent}`}
                                  />
                                  <span className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
                                    {leave.name || leave.type}
                                  </span>
                                  <span className="text-slate-300">|</span>
                                  <span className="text-sm text-slate-500 font-medium">
                                    {leave.totalDays} days
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <EmptyState
                      icon={CalendarOff}
                      title="Clear Schedule"
                      subtitle="No upcoming leaves or holidays found."
                    />
                  )}
                </div>

                {/* ================= PAST ================= */}
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <h3 className="text-lg font-semibold text-slate-800 tracking-tight">
                      Past Leaves & Holidays
                    </h3>
                    <div className="h-[1px] flex-1 bg-gradient-to-r from-slate-200 to-transparent" />
                  </div>

                  {pastLeaves.length > 0 ? (
                    <div className="bg-white/80 backdrop-blur-md border border-slate-200 rounded-3xl shadow-lg overflow-hidden">
                      {/* Scroll After 5 Rows */}
                      <div className="max-h-[420px] overflow-y-auto custom-scroll">
                        {pastLeaves.map((leave) => {
                          const config = getConfig(leave.name);

                          return (
                            <div
                              key={leave._id}
                              className="px-8 py-6 flex items-center justify-between border-b last:border-0 border-slate-100 hover:bg-slate-50 transition-all duration-300 group"
                            >
                              <div className="flex items-center gap-14 w-full">
                                {/* Date Section */}
                                <div className="flex items-center gap-6 min-w-[340px]">
                                  <span className="text-sm font-semibold text-slate-700">
                                    {new Date(
                                      leave.fromDate,
                                    ).toLocaleDateString("en-GB", {
                                      day: "2-digit",
                                      month: "short",
                                      year: "numeric",
                                    })}
                                  </span>

                                  {/* CLEAR ARROW FIXED */}
                                  <div className="flex items-center gap-2 opacity-70 group-hover:opacity-100 transition">
                                    <div className="w-12 h-[2px] bg-slate-400 rounded-full" />
                                    <ChevronRight
                                      size={18}
                                      className="text-slate-500"
                                    />
                                  </div>

                                  <span className="text-sm font-semibold text-slate-700">
                                    {new Date(leave.toDate).toLocaleDateString(
                                      "en-GB",
                                      {
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                      },
                                    )}
                                  </span>
                                </div>

                                {/* Info Section */}
                                <div className="flex items-center gap-4">
                                  <div
                                    className={`w-3 h-3 rounded-full ${config.accent} opacity-70`}
                                  />

                                  <span className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
                                    {leave.name}
                                  </span>

                                  <span className="text-slate-300">|</span>

                                  <span
                                    className={`px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wide ${
                                      leave.status?.toLowerCase() === "approved"
                                        ? "bg-emerald-100 text-emerald-700"
                                        : "bg-rose-100 text-rose-600"
                                    }`}
                                  >
                                    {leave.status}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <EmptyState
                      icon={History}
                      title="No History Yet"
                      subtitle="There are no past leave records found."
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
