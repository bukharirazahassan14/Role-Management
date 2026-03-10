"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Waves,
  Palmtree,
  Briefcase,
  Stethoscope,
  CalendarDays,
  Loader2,
  ArrowLeft,
  X,
  ChevronRight,
  Calendar,
  Mail,
  FileText,
  Send,
  FileBarChart,
  CheckCircle2,
  AlertCircle,
  Clock,
} from "lucide-react";

const LEAVE_CONFIG = {
  Sick: { color: "text-cyan-600", bg: "bg-cyan-50", icon: <Waves size={18} /> },
  Annual: {
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    icon: <Palmtree size={18} />,
  },
  Casual: {
    color: "text-amber-600",
    bg: "bg-amber-50",
    icon: <Briefcase size={18} />,
  },
  Medical: {
    color: "text-rose-600",
    bg: "bg-rose-50",
    icon: <Stethoscope size={18} />,
  },
  Default: {
    color: "text-blue-600",
    bg: "bg-blue-50",
    icon: <CalendarDays size={18} />,
  },
};

export default function LeaveBalanceView() {
  const [balances, setBalances] = useState([]);
  const [requests, setRequests] = useState([]); // Track requests for booked calculation
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  // Form States
  const [selectedLeaveType, setSelectedLeaveType] = useState("");
  const [fromDate, setFromDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [toDate, setToDate] = useState(new Date().toISOString().split("T")[0]);
  const [teamEmail, setTeamEmail] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const loginID = localStorage.getItem("loginID");
    if (!loginID) return;
    try {
      const [balRes, reqRes] = await Promise.all([
        fetch(`/api/leaves/leavebalance?employeeId=${loginID}`),
        fetch(`/api/leaves/getrequests?employeeId=${loginID}`),
      ]);
      const balResult = await balRes.json();
      const reqResult = await reqRes.json();

      if (balResult.success) setBalances(balResult.data);
      if (reqResult.success) setRequests(reqResult.data);
    } catch (error) {
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (msg, type = "success") => {
    setToast({ show: true, message: msg, type });
    setTimeout(
      () => setToast({ show: false, message: "", type: "success" }),
      3000,
    );
  };

  const getBookedDays = useCallback(
    (policyId) => {
      return requests
        .filter(
          (req) =>
            req.leavePolicyId === policyId &&
            req.status?.toLowerCase() === "pending",
        )
        .reduce((sum, req) => sum + (req.totalDays || 0), 0);
    },
    [requests],
  );

  const activePolicy = useMemo(() => {
    return balances.find((b) => b.leavePolicyId === selectedLeaveType) || null;
  }, [selectedLeaveType, balances]);

  const bookedPending = useMemo(
    () => getBookedDays(selectedLeaveType),
    [selectedLeaveType, getBookedDays],
  );
  const currentActiveBalance = useMemo(
    () => activePolicy?.currentBalance || 0,
    [activePolicy],
  );
  const effectiveBalance = useMemo(
    () => currentActiveBalance - bookedPending,
    [currentActiveBalance, bookedPending],
  );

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

  const calculatedDays = useMemo(
    () => dynamicRows.filter((r) => !r.isWeekend).length,
    [dynamicRows],
  );

  const handleSubmit = async () => {
    if (!selectedLeaveType) {
      showNotification("Please select leave type", "error");
      return;
    }

    if (!fromDate || !toDate) {
      showNotification("Please select leave dates", "error");
      return;
    }

    if (calculatedDays > effectiveBalance) {
      showNotification(
        "Insufficient balance (Pending requests included)",
        "error",
      );
      return;
    }

    const loginID = localStorage.getItem("loginID");

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/leaves/requestleave", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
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

      if (!response.ok) {
        showNotification(
          result.error || "Unable to submit leave request",
          "error",
        );
        return;
      }

      if (result.success) {
        showNotification("Application Submitted!");
        setIsApplying(false);
        fetchData();
      }
    } catch (error) {
      showNotification("Network error", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Loader2 className="animate-spin text-blue-500" size={40} />
        <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">
          Loading...
        </p>
      </div>
    );
  }

  return (
    <div className="relative font-sans antialiased">
      {toast.show && (
        <div
          className={`fixed top-10 right-10 z-[100] flex items-center gap-3 px-6 py-4 rounded-2xl shadow-2xl border animate-in slide-in-from-right-10 ${toast.type === "success" ? "bg-white border-emerald-100 text-emerald-600" : "bg-white border-rose-100 text-rose-600"}`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertCircle size={18} />
          )}
          <span className="text-[13px] font-bold">{toast.message}</span>
        </div>
      )}

      {isApplying ? (
        <div className="min-h-screen bg-[#f1f2f4] p-3 md:p-6 lg:p-10 animate-in slide-in-from-bottom duration-500">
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
                <div className="space-y-3">
                  <label className="text-[13px] font-bold text-slate-700 ml-1">
                    Leave type <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      disabled
                      value={selectedLeaveType}
                      className="w-full pl-4 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-xl text-[14px] text-slate-500 appearance-none shadow-sm cursor-not-allowed"
                    >
                      {balances.map((item) => (
                        <option key={item._id} value={item.leavePolicyId}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                    <ChevronRight
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 rotate-90"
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
                        id="fromDateInput"
                        type="date"
                        min={new Date().toISOString().split("T")[0]}
                        value={fromDate}
                        onChange={(e) => setFromDate(e.target.value)}
                        className="w-full outline-none text-[14px] text-slate-600 bg-transparent relative z-10"
                      />

                      <Calendar
                        size={18}
                        className="text-slate-300 group-hover:text-blue-500 transition-colors cursor-pointer"
                        onClick={() =>
                          document.getElementById("fromDateInput")?.showPicker()
                        }
                      />
                    </div>

                    <div className="relative flex items-center bg-white border border-slate-200 rounded-xl p-3 shadow-sm group focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-all">
                      <input
                        id="toDateInput"
                        type="date"
                        min={fromDate || new Date().toISOString().split("T")[0]}
                        value={toDate}
                        onChange={(e) => setToDate(e.target.value)}
                        className="w-full outline-none text-[14px] text-slate-600 bg-transparent relative z-10"
                      />

                      <Calendar
                        size={18}
                        className="text-slate-300 group-hover:text-blue-500 transition-colors cursor-pointer"
                        onClick={() =>
                          document.getElementById("toDateInput")?.showPicker()
                        }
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

              {/* Right Sidebar */}
              <div className="w-full lg:w-[380px] bg-white border-l border-slate-100 p-6 space-y-6">
                <div className="bg-blue-50/50 border border-blue-100 rounded-3xl p-6 space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-blue-100/50">
                    <span className="text-[13px] font-bold text-slate-700">
                      As on{" "}
                      <span className="font-medium text-slate-500">
                        {new Date(fromDate || new Date()).toLocaleDateString(
                          "en-GB",
                          {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          },
                        )}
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
                      {effectiveBalance}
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
                      {effectiveBalance - calculatedDays}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-50/50 border border-slate-100 rounded-3xl p-6 space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200/50">
                    <span className="text-[13px] font-bold text-slate-700">
                      As on{" "}
                      <span className="font-medium text-slate-500">
                        {activePolicy?.expirationDate
                          ? new Date(
                              activePolicy.expirationDate,
                            ).toLocaleDateString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "End of Year"}
                      </span>
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[13px] text-slate-600">
                      Estimated balance
                    </span>
                    <span className="text-[15px] font-bold text-slate-800">
                      {effectiveBalance - calculatedDays}
                    </span>
                  </div>
                </div>

                <button className="w-full flex items-center justify-center gap-2 py-3 border-2 border-blue-100 text-blue-500 font-bold text-[13px] rounded-2xl hover:bg-blue-50 transition-all active:scale-[0.98]">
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
                disabled={
                  isSubmitting ||
                  (fromDate &&
                    fromDate < new Date().toISOString().split("T")[0])
                }
                className="flex items-center gap-2 bg-[#1E90FF] hover:bg-blue-600 text-white px-10 py-3 rounded-xl font-bold text-[14px] shadow-lg shadow-blue-100 transition-all active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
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
      ) : (
        <div className="px-4 md:px-10 py-6 space-y-3 bg-[#f8fafc] min-h-[500px]">
          {balances && balances.length > 0 ? (
            balances.map((item) => {
              const config = LEAVE_CONFIG[item.name] || LEAVE_CONFIG["Default"];
              const booked = getBookedDays(item.leavePolicyId);
              return (
                <div
                  key={item._id}
                  className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex items-center justify-between shadow-sm hover:shadow-md transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`p-2 rounded-lg ${config.bg} ${config.color} group-hover:scale-110 transition-transform`}
                    >
                      {config.icon}
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-700 text-[15px]">
                        {item.name}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium tracking-tight">
                        Cycle: {item.cycle}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-6 md:gap-10">
                    <div className="flex items-center gap-6 md:gap-8 text-center">
                      <div className="flex flex-col items-center min-w-[60px]">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight mb-0.5">
                          Total
                        </span>
                        <span className="text-[14px] font-bold text-slate-800">
                          {item.currentBalance}
                        </span>
                      </div>
                      <div className="flex flex-col items-center min-w-[60px]">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight mb-0.5">
                          Used
                        </span>
                        <span className="text-[14px] font-bold text-rose-500">
                          {item.used}
                        </span>
                      </div>
                      <div className="flex flex-col items-center min-w-[60px]">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight mb-0.5">
                          Booked
                        </span>
                        <span className="text-[14px] font-bold text-amber-500">
                          {booked}
                        </span>
                      </div>
                      <div className="flex flex-col items-center min-w-[60px]">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight mb-0.5">
                          Available
                        </span>
                        <span className="text-[14px] font-bold text-emerald-600">
                          {item.currentBalance - booked}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedLeaveType(item.leavePolicyId);
                        setIsApplying(true);
                      }}
                      className="hidden lg:block border border-blue-400 text-blue-500 px-6 py-1.5 rounded-lg text-[13px] font-bold hover:bg-blue-600 hover:text-white transition-all duration-300 whitespace-nowrap"
                    >
                      Apply Leave
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            /* HIGH-FIDELITY EMPTY STATE */
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-[32px] border border-slate-100 shadow-sm relative overflow-hidden">
              <div className="absolute inset-0 bg-blue-500 rounded-full blur-[100px] opacity-5 animate-pulse" />
              <div className="relative bg-white border border-slate-100 p-8 rounded-[3rem] shadow-2xl mb-6">
                <div className="bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-400 p-6 rounded-[2.5rem] shadow-inner">
                  <CalendarDays
                    size={48}
                    className="text-white"
                    strokeWidth={1.5}
                  />
                </div>
              </div>
              <h3 className="text-slate-800 font-black text-xl tracking-tight">
                Everything&apos;s Clear!
              </h3>
              <p className="text-slate-400 text-sm mt-2 font-medium">
                No leave balance history found for your profile.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
