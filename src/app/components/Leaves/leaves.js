"use client";
import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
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
  Umbrella,
  Coffee,
  Sun,
  Compass,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from "lucide-react";

import LeaveBalanceView from "./LeaveBalanceView";
import LeaveRequestsView from "./LeaveRequestsView";

const PALETTES = [
  {
    color: "text-cyan-600",
    bg: "bg-cyan-50",
    accent: "bg-cyan-400",
    icon: <Waves size={20} />,
  },
  {
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    accent: "bg-emerald-500",
    icon: <Palmtree size={20} />,
  },
  {
    color: "text-amber-600",
    bg: "bg-amber-50",
    accent: "bg-amber-400",
    icon: <Briefcase size={20} />,
  },
  {
    color: "text-rose-600",
    bg: "bg-rose-50",
    accent: "bg-rose-500",
    icon: <Stethoscope size={20} />,
  },
  {
    color: "text-indigo-600",
    bg: "bg-indigo-50",
    accent: "bg-indigo-400",
    icon: <PartyPopper size={20} />,
  },
  {
    color: "text-purple-600",
    bg: "bg-purple-50",
    accent: "bg-purple-400",
    icon: <Umbrella size={20} />,
  },
  {
    color: "text-orange-600",
    bg: "bg-orange-50",
    accent: "bg-orange-400",
    icon: <Sun size={20} />,
  },
  {
    color: "text-pink-600",
    bg: "bg-pink-50",
    accent: "bg-pink-400",
    icon: <Heart size={20} />,
  },
  {
    color: "text-blue-600",
    bg: "bg-blue-50",
    accent: "bg-blue-400",
    icon: <Compass size={20} />,
  },
  {
    color: "text-teal-600",
    bg: "bg-teal-50",
    accent: "bg-teal-400",
    icon: <Coffee size={20} />,
  },
];

export default function LeaveManagement() {
  const [activeTab, setActiveTab] = useState("Leave Summary");
  const [isLoading, setIsLoading] = useState(true);
  const [isApplying, setIsApplying] = useState(false);
  const [toast, setToast] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fromDateRef = useRef(null);
  const toDateRef = useRef(null);

  // Form States
  const todayDate = new Date().toISOString().split("T")[0];
  const [fromDate, setFromDate] = useState(todayDate);
  const [toDate, setToDate] = useState(todayDate);
  const [leaveBalances, setLeaveBalances] = useState([]);
  const [requests, setRequests] = useState([]);
  const [selectedLeaveType, setSelectedLeaveType] = useState("");
  const [teamEmail, setTeamEmail] = useState("");
  const [reason, setReason] = useState("");
  const [summaryStats, setSummaryStats] = useState({
    booked: 0,
    rejected: 0,
    approved: 0,
    pending: 0,
  });

  const [upcomingLeaves, setUpcomingLeaves] = useState([]);
  const [pastLeaves, setPastLeaves] = useState([]);

  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const scrollRef = useRef(null);
  const [isAtBottom, setIsAtBottom] = useState(false);
  const [showArrow, setShowArrow] = useState(false);

  const [isOverlapping, setIsOverlapping] = useState(false);
  const [overlapDate, setOverlapDate] = useState("");

  useEffect(() => {
    if (fromDate && toDate && upcomingLeaves) {
      const start = new Date(fromDate);
      const end = new Date(toDate);

      const conflict = upcomingLeaves.find((leave) => {
        const leaveStart = new Date(leave.fromDate);
        const leaveEnd = new Date(leave.toDate);
        // Check if any date in the new range falls inside an existing leave range
        return start <= leaveEnd && end >= leaveStart;
      });

      if (conflict) {
        setIsOverlapping(true);
        setOverlapDate(
          new Date(conflict.fromDate).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
        );
      } else {
        setIsOverlapping(false);
      }
    }
  }, [fromDate, toDate, upcomingLeaves]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 4000);

      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    const checkScroll = () => {
      if (scrollRef.current) {
        const { scrollHeight, clientHeight } = scrollRef.current;
        setShowArrow(scrollHeight > clientHeight);
      }
    };
    // Small timeout to ensure data is rendered before measuring
    const timer = setTimeout(checkScroll, 100);
    return () => clearTimeout(timer);
  }, [upcomingLeaves]);

  const handleScroll = () => {
    if (scrollRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
      const reachedBottom = scrollTop + clientHeight >= scrollHeight - 20;
      setIsAtBottom(reachedBottom);
    }
  };

  const scrollToggle = () => {
    if (scrollRef.current) {
      const target = isAtBottom ? 0 : scrollRef.current.scrollHeight;
      scrollRef.current.scrollTo({ top: target, behavior: "smooth" });
    }
  };

  const scrollRefPast = useRef(null);
  const [isAtBottomPast, setIsAtBottomPast] = useState(false);
  const [showArrowPast, setShowArrowPast] = useState(false);

  const handleScrollPast = () => {
    if (scrollRefPast.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollRefPast.current;
      setIsAtBottomPast(scrollTop + clientHeight >= scrollHeight - 20);
    }
  };

  const scrollTogglePast = () => {
    if (scrollRefPast.current) {
      const target = isAtBottomPast ? 0 : scrollRefPast.current.scrollHeight;
      scrollRefPast.current.scrollTo({ top: target, behavior: "smooth" });
    }
  };

  useEffect(() => {
    const checkScrollPast = () => {
      if (scrollRefPast.current) {
        const { scrollHeight, clientHeight } = scrollRefPast.current;
        setShowArrowPast(scrollHeight > clientHeight);
      }
    };
    const timer = setTimeout(checkScrollPast, 100);
    return () => clearTimeout(timer);
  }, [pastLeaves]);

  const yearRangeString = useMemo(
    () => `01-Jan-${currentYear} - 31-Dec-${currentYear}`,
    [currentYear],
  );

  const handlePrevYear = () => setCurrentYear((prev) => prev - 1);
  const handleNextYear = () => setCurrentYear((prev) => prev + 1);

  const fetchData = useCallback(async () => {
    const loginID = localStorage.getItem("loginID");
    if (!loginID) return;
    setIsLoading(true);
    try {
      const [balRes, reqRes] = await Promise.all([
        fetch(
          `/api/leaves/leavesummary/leavebalance?employeeId=${loginID}&year=${currentYear}`,
        ),
        fetch(
          `/api/leaves/getrequests?employeeId=${loginID}&year=${currentYear}`,
        ),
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
  }, [currentYear]);

  const fetchSummaryStats = useCallback(async () => {
    const loginID = localStorage.getItem("loginID");
    if (!loginID) return;
    try {
      const res = await fetch(
        `/api/leaves/leavesummary/getstats?employeeId=${loginID}&year=${currentYear}`,
      );
      const result = await res.json();
      if (result.success) setSummaryStats(result.data);
    } catch (error) {
      console.error("Failed to fetch summary stats:", error);
    }
  }, [currentYear]);

  const fetchUpcoming = useCallback(async () => {
    const loginID = localStorage.getItem("loginID");
    if (!loginID) return;
    try {
      const res = await fetch(
        `/api/leaves/getupcoming?employeeId=${loginID}&year=${currentYear}`,
      );
      const result = await res.json();
      if (result.success) setUpcomingLeaves(result.data);
    } catch (error) {
      console.error("Failed to fetch upcoming:", error);
    }
  }, [currentYear]);

  const fetchPast = useCallback(async () => {
    const loginID = localStorage.getItem("loginID");
    if (!loginID) return;
    try {
      const res = await fetch(
        `/api/leaves/getpast?employeeId=${loginID}&year=${currentYear}`,
      );
      const result = await res.json();
      if (result.success) setPastLeaves(result.data);
    } catch (error) {
      console.error("Failed to fetch past leaves:", error);
    }
  }, [currentYear]);

  useEffect(() => {
    fetchData();
    fetchSummaryStats();
    fetchUpcoming();
    fetchPast();
  }, [fetchData, fetchSummaryStats, fetchUpcoming, fetchPast]);

  // LIVE API CALCULATION FOR GRID (Available/Used)
  const leaveStats = useMemo(() => {
    return leaveBalances.map((bal) => {
      const booked = requests
        .filter(
          (r) =>
            r.leavePolicyId === bal.leavePolicyId &&
            r.status?.toLowerCase() === "approved",
        )
        .reduce((sum, r) => sum + (r.totalDays || 0), 0);
      return {
        type: bal.name,
        available: bal.balance,
        booked:bal.used,
      };
    });
  }, [leaveBalances, requests]);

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
    if (!selectedLeaveType) {
      setToast({
        type: "error",
        message: "Please select a leave type.",
      });
      return;
    }

    if (!fromDate || !toDate) {
      setToast({
        type: "error",
        message: "Please select leave dates.",
      });
      return;
    }

    const loginID = localStorage.getItem("loginID");

    if (!loginID) {
      setToast({
        type: "error",
        message: "Employee ID not found. Please login again.",
      });
      return;
    }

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
        // ✅ Check if overlapping leave
        if (result?.error?.includes("already applied for leave")) {
          const match = result.error.match(/\d{2}\s\w{3}\s\d{4}/);
          setOverlapDate(match ? match[0] : null);
          setIsOverlapping(true);
        } else {
          setToast({
            type: "error",
            message: result.error || "Unable to submit leave request.",
          });
        }
        return;
      }

      if (result.success) {
        setToast({
          type: "success",
          message: result.message || "Leave request submitted successfully.",
        });

        setIsApplying(false);
        setSelectedLeaveType("");
        setReason("");
        setTeamEmail("");

        fetchData();
        fetchSummaryStats();
      }
    } catch (error) {
      console.error(error);

      setToast({
        type: "error",
        message: "Network error. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getConfig = useCallback((type) => {
    if (!type) return PALETTES[0];
    const charCodeSum = type
      .split("")
      .reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return PALETTES[charCodeSum % PALETTES.length];
  }, []);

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
    // Get today's date in YYYY-MM-DD format for the 'min' attribute
    const today = new Date().toISOString().split("T")[0];

    return (
      <div className="min-h-screen bg-[#f1f2f4] p-3 md:p-6 lg:p-10 font-sans antialiased animate-in slide-in-from-bottom duration-500">
        <style
          dangerouslySetInnerHTML={{
            __html: `
            input[type="date"]::-webkit-calendar-picker-indicator {
              opacity: 0;
              display: none;
            }
          `,
          }}
        />

        <div className="max-w-[1400px] mx-auto bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col min-h-[90vh] overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsApplying(false)}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors cursor-pointer"
              >
                <ArrowLeft size={20} />
              </button>
              <h2 className="text-xl font-bold text-slate-800 tracking-tight">
                Apply Leave
              </h2>
            </div>
            <button
              onClick={() => setIsApplying(false)}
              className="p-2 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-full transition-all cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
          <div className="flex-1 flex flex-col lg:flex-row bg-[#F8FAFC]">
            <div className="flex-1 p-6 md:p-10 space-y-8 overflow-y-auto max-h-[calc(100vh-200px)]">
              {/* Overlap Message Display */}
              {isOverlapping && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start gap-3 shadow-sm">
                    <div className="p-2 bg-rose-100 rounded-xl">
                      <AlertCircle size={18} className="text-rose-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-[13px] font-bold text-rose-800">
                        Date Conflict
                      </h4>
                      <p className="text-[12px] text-rose-600 mt-0.5 font-medium">
                        You&apos;ve already applied for Leave on{" "}
                        {overlapDate || "this date"}.
                      </p>
                    </div>
                  </div>
                </div>
              )}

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
                  <div
                    className={`relative flex items-center bg-white border rounded-xl p-3 shadow-sm group focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-all ${isOverlapping ? "border-rose-300" : "border-slate-200"}`}
                  >
                    <input
                      ref={fromDateRef}
                      type="date"
                      min={today}
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      className="w-full outline-none text-[14px] text-slate-600 bg-transparent"
                    />

                    <Calendar
                      size={18}
                      className="text-slate-400 cursor-pointer"
                      onClick={() => fromDateRef.current?.showPicker()}
                    />
                  </div>
                  <div
                    className={`relative flex items-center bg-white border rounded-xl p-3 shadow-sm group focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-all ${isOverlapping ? "border-rose-300" : "border-slate-200"}`}
                  >
                    <input
                      ref={toDateRef}
                      type="date"
                      min={fromDate || today}
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                      className="w-full outline-none text-[14px] text-slate-600 bg-transparent"
                    />

                    <Calendar
                      size={18}
                      className="text-slate-400 cursor-pointer"
                      onClick={() => toDateRef.current?.showPicker()}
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
                  />
                </div>
              </div>
            </div>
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
                      {leaveBalances.find(
                        (i) => i.leavePolicyId === selectedLeaveType,
                      )?.expirationDate
                        ? new Date(
                            leaveBalances.find(
                              (i) => i.leavePolicyId === selectedLeaveType,
                            ).expirationDate,
                          ).toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })
                        : "31 Dec 2026"}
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
              <button className="w-full flex items-center justify-center gap-2 py-3 border-2 border-blue-100 text-blue-500 font-bold text-[13px] rounded-2xl hover:bg-blue-50 transition-all cursor-pointer">
                <FileBarChart size={18} /> View Leave Report
              </button>
            </div>
          </div>
          <div className="p-6 bg-white border-t border-slate-100 flex items-center justify-between">
            <button
              onClick={() => setIsApplying(false)}
              className="px-8 py-3 rounded-xl font-bold text-slate-400 hover:bg-slate-50 transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSubmitting || isOverlapping || fromDate < today}
              className={`flex items-center gap-2 px-10 py-3 rounded-xl font-bold text-[14px] shadow-lg transition-all active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed
                ${
                  isOverlapping || fromDate < today
                    ? "bg-slate-200 text-slate-400 shadow-none"
                    : "bg-[#1E90FF] hover:bg-blue-600 text-white shadow-blue-100"
                }`}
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
    <>
      {/* Toast */}
      {toast && (
        <div className="fixed top-6 right-6 z-50">
          <div
            className={`px-5 py-3 rounded-xl shadow-xl text-sm font-semibold
          ${
            toast.type === "error"
              ? "bg-red-50 text-red-600 border border-red-200"
              : "bg-emerald-50 text-emerald-600 border border-emerald-200"
          }`}
          >
            {toast.type === "error" ? "⚠️" : "✅"} {toast.message}
          </div>
        </div>
      )}

      {/* YOUR ORIGINAL PAGE */}

      <div className="min-h-screen bg-[#f1f2f4] p-3 md:p-8 font-sans antialiased animate-in fade-in duration-700">
        <div className="max-w-[1600px] mx-auto bg-white border border-slate-200 rounded-2xl md:rounded-[32px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden flex flex-col">
          {/* Header Section with consistent gradient background */}
          <div className="px-4 md:px-10 pt-6 space-y-6 bg-gradient-to-br from-slate-50 via-white to-slate-100/60">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex p-1 bg-white border border-slate-200 rounded-xl shadow-sm">
                {["Leave Summary", "Leave Balance", "Leave Requests"].map(
                  (tab) => {
                    const isActive = activeTab === tab;
                    return (
                      <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`relative px-5 py-2 text-[13px] font-semibold rounded-lg transition-all duration-200 whitespace-nowrap ${isActive ? "bg-blue-50 text-blue-600" : "text-slate-500 hover:text-slate-700"}`}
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
              {(activeTab === "Leave Summary" ||
                activeTab === "Leave Requests") && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setIsOverlapping(false);
                      setOverlapDate(null);
                      setIsApplying(true);
                    }}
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

            {activeTab === "Leave Summary" && (
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
                <div className="flex flex-wrap gap-3">
                  {[
                    {
                      label: "Leave Used",
                      value: `${summaryStats.booked} day(s)`,
                      icon: (
                        <BookmarkCheck size={16} className="text-blue-500" />
                      ),
                    },
                    {
                      label: "Rejected",
                      value: summaryStats.rejected,
                      icon: <XCircle size={16} className="text-rose-500" />,
                    },
                    {
                      label: "Approved",
                      value: summaryStats.approved,
                      icon: (
                        <CheckCircle2 size={16} className="text-emerald-500" />
                      ),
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
                <div className="flex items-center bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-sm">
                  <button
                    onClick={handlePrevYear}
                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition"
                  >
                    <ChevronLeft size={16} strokeWidth={2.5} />
                  </button>
                  <div className="flex items-center gap-2 px-4 text-[13px] font-semibold text-slate-700 border-x border-slate-200">
                    <Calendar size={14} className="text-blue-600" />
                    <span>{yearRangeString}</span>
                  </div>
                  <button
                    onClick={handleNextYear}
                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition"
                  >
                    <ChevronRight size={16} strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Content Section */}
          <div className="flex-1 bg-white">
            {activeTab === "Leave Balance" ? (
              <LeaveBalanceView />
            ) : activeTab === "Leave Requests" ? (
              <LeaveRequestsView />
            ) : (
              <>
                {/* Grid Section with conditional empty state */}
                <div className="px-4 md:px-10 py-8 md:py-12 bg-gradient-to-br from-slate-50 to-slate-100 border-b border-slate-200/60">
                  {leaveStats.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-8">
                      {leaveStats.map((stat, i) => {
                        const config = getConfig(stat.type);
                        const total =
                          (stat.available || 0) + (stat.booked || 0);
                        const usedPercentage =
                          ((stat.booked || 0) / (total || 1)) * 100;

                        return (
                          <div
                            key={i}
                            className="group relative overflow-hidden rounded-3xl bg-white/80 backdrop-blur-xl border border-white/40 shadow-[0_15px_40px_rgba(0,0,0,0.06)] hover:shadow-[0_25px_60px_rgba(0,0,0,0.12)] transition-all duration-500 hover:-translate-y-2"
                          >
                            <div
                              className={`absolute top-0 left-0 w-full h-1 ${config.accent}`}
                            />
                            <div
                              className={`absolute -top-10 -right-10 w-32 h-32 rounded-full ${config.bg} opacity-30 blur-3xl group-hover:scale-125 transition-all duration-700`}
                            />
                            <div className="relative p-6 flex flex-col gap-5">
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
                              <div>
                                <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.15em] mb-1">
                                  {stat.type}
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
                              <div className="flex justify-between text-xs font-semibold text-slate-500">
                                <span>Used: {stat.booked}</span>
                                <span className="opacity-60">
                                  {Math.round(usedPercentage)}%
                                </span>
                              </div>
                              <div className="relative w-full h-2 bg-slate-200/60 rounded-full overflow-hidden">
                                <div
                                  className={`absolute left-0 top-0 h-full ${config.accent} rounded-full transition-all duration-1000 ease-out`}
                                  style={{ width: `${usedPercentage}%` }}
                                />
                              </div>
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
                  ) : (
                    /* MATCHED MODERN EMPTY STATE FOR GRID SECTION */
                    <div className="flex flex-col items-center justify-center py-20 bg-white rounded-[32px] border border-slate-100 shadow-sm relative overflow-hidden">
                      {/* The high-fidelity glow animation */}
                      <div className="absolute inset-0 bg-blue-500 rounded-full blur-[100px] opacity-5 animate-pulse" />

                      {/* The nested icon container with large shadows */}
                      <div className="relative bg-white border border-slate-100 p-8 rounded-[3rem] shadow-2xl mb-6">
                        <div className="bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-400 p-6 rounded-[2.5rem] shadow-inner">
                          <CalendarDays
                            size={48}
                            className="text-white"
                            strokeWidth={1.5}
                          />
                        </div>
                      </div>

                      {/* Typography aligned with the leavebalance style */}
                      <h3 className="text-slate-800 font-black text-xl tracking-tight">
                        No Leave Policies
                      </h3>
                      <p className="text-slate-400 text-sm mt-2 font-medium">
                        There are no leave policies assigned to your profile
                        yet.
                      </p>
                    </div>
                  )}
                </div>

                {/* Lists Section with consistent background */}
                <div className="px-4 md:px-10 py-10 space-y-12 bg-gradient-to-br from-slate-50 to-slate-100/60">
                  {/* UPCOMING SECTION */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-4">
                      <h3 className="text-base sm:text-lg font-semibold text-slate-800 tracking-tight">
                        Upcoming Leaves & Holidays
                      </h3>
                      <div className="h-[1px] flex-1 bg-gradient-to-r from-slate-200 to-transparent" />
                    </div>

                    <div className="relative group/container">
                      <div className="bg-white/80 backdrop-blur-md border border-slate-200 rounded-[24px] sm:rounded-[32px] shadow-lg overflow-hidden">
                        <div
                          ref={scrollRef}
                          onScroll={handleScroll}
                          className="max-h-[420px] overflow-y-auto no-scrollbar scroll-smooth"
                          style={{
                            scrollbarWidth: "none",
                            msOverflowStyle: "none",
                          }}
                        >
                          {upcomingLeaves && upcomingLeaves.length > 0 ? (
                            upcomingLeaves.map((leave, index) => {
                              const palette = PALETTES[index % PALETTES.length];
                              return (
                                <div
                                  key={leave._id}
                                  className="px-4 py-5 sm:px-8 sm:py-6 border-b last:border-0 border-slate-100 hover:bg-slate-50/80 transition-all duration-300 group"
                                >
                                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-14">
                                    <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-6 sm:w-[340px] shrink-0">
                                      <span className="text-[13px] sm:text-sm font-semibold text-slate-700 whitespace-nowrap">
                                        {new Date(
                                          leave.fromDate,
                                        ).toLocaleDateString("en-GB", {
                                          day: "2-digit",
                                          month: "short",
                                          year: "numeric",
                                        })}
                                      </span>
                                      <div className="flex items-center gap-2 opacity-40 group-hover:opacity-100 transition-all duration-500">
                                        <div
                                          className={`w-8 sm:w-12 h-[2px] rounded-full ${palette.accent}`}
                                        />
                                        <ChevronRight
                                          size={16}
                                          className={palette.color}
                                        />
                                      </div>
                                      <span className="text-[13px] sm:text-sm font-semibold text-slate-700 whitespace-nowrap">
                                        {new Date(
                                          leave.toDate,
                                        ).toLocaleDateString("en-GB", {
                                          day: "2-digit",
                                          month: "short",
                                          year: "numeric",
                                        })}
                                      </span>
                                    </div>
                                    <div className="flex items-center flex-wrap gap-3 border-t sm:border-0 pt-3 sm:pt-0">
                                      <div
                                        className={`${palette.color} opacity-80`}
                                      >
                                        {palette.icon}
                                      </div>
                                      <span className="text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider">
                                        {leave.name}
                                      </span>
                                      <span className="hidden sm:inline text-slate-200 font-light">
                                        |
                                      </span>
                                      <span className="text-[12px] sm:text-[13px] text-slate-500 font-semibold bg-slate-100 sm:bg-transparent px-2 py-0.5 sm:p-0 rounded-md">
                                        {leave.totalDays}{" "}
                                        {leave.totalDays > 1 ? "days" : "day"}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-[32px] border border-slate-100 shadow-sm relative overflow-hidden">
                              {/* High-fidelity glow animation */}
                              <div className="absolute inset-0 bg-blue-500 rounded-full blur-[100px] opacity-5 animate-pulse" />

                              {/* Large nested icon container */}
                              <div className="relative bg-white border border-slate-100 p-8 rounded-[3rem] shadow-2xl mb-6">
                                <div className="bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-400 p-6 rounded-[2.5rem] shadow-inner">
                                  <CalendarDays
                                    size={48}
                                    className="text-white"
                                    strokeWidth={1.5}
                                  />
                                </div>
                              </div>

                              {/* Typography synchronized with leavebalanceview */}
                              <h3 className="text-slate-800 font-black text-xl tracking-tight text-center">
                                Everything&apos;s Clear!
                              </h3>
                              <p className="text-slate-400 text-sm mt-2 font-medium text-center">
                                No upcoming leaves or holidays scheduled.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                      {showArrow && (
                        <button
                          onClick={scrollToggle}
                          className="absolute -bottom-6 left-1/2 -translate-x-1/2 p-3 sm:p-3.5 rounded-full shadow-[0_10px_25px_-5px_rgba(59,130,246,0.5)] z-20 bg-gradient-to-br from-indigo-600 to-blue-500 text-white hover:scale-110 transition-transform duration-200 border-2 border-white"
                        >
                          {isAtBottom ? (
                            <ChevronUp size={20} />
                          ) : (
                            <ChevronDown size={20} className="animate-bounce" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* PAST SECTION */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-4">
                      <h3 className="text-base sm:text-lg font-semibold text-slate-800 tracking-tight">
                        Past Leaves & Holidays
                      </h3>
                      <div className="h-[1px] flex-1 bg-gradient-to-r from-slate-200 to-transparent" />
                    </div>

                    <div className="relative group/container">
                      <div className="bg-white/80 backdrop-blur-md border border-slate-200 rounded-[24px] sm:rounded-[32px] shadow-lg overflow-hidden">
                        <div
                          ref={scrollRefPast}
                          onScroll={handleScrollPast}
                          className="max-h-[420px] overflow-y-auto no-scrollbar scroll-smooth"
                          style={{
                            scrollbarWidth: "none",
                            msOverflowStyle: "none",
                          }}
                        >
                          {pastLeaves && pastLeaves.length > 0 ? (
                            pastLeaves.map((leave, index) => {
                              const palette = PALETTES[index % PALETTES.length];
                              return (
                                <div
                                  key={leave._id}
                                  className="px-4 py-5 sm:px-8 sm:py-6 border-b last:border-0 border-slate-100 hover:bg-slate-50/80 transition-all duration-300 group"
                                >
                                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-14">
                                    <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-6 sm:w-[340px] shrink-0">
                                      <span className="text-[13px] sm:text-sm font-semibold text-slate-700 whitespace-nowrap">
                                        {new Date(
                                          leave.fromDate,
                                        ).toLocaleDateString("en-GB", {
                                          day: "2-digit",
                                          month: "short",
                                          year: "numeric",
                                        })}
                                      </span>
                                      <div className="flex items-center gap-2 opacity-40 group-hover:opacity-100 transition-all duration-500">
                                        <div
                                          className={`w-8 sm:w-12 h-[2px] rounded-full ${palette.accent}`}
                                        />
                                        <ChevronRight
                                          size={16}
                                          className={palette.color}
                                        />
                                      </div>
                                      <span className="text-[13px] sm:text-sm font-semibold text-slate-700 whitespace-nowrap">
                                        {new Date(
                                          leave.toDate,
                                        ).toLocaleDateString("en-GB", {
                                          day: "2-digit",
                                          month: "short",
                                          year: "numeric",
                                        })}
                                      </span>
                                    </div>
                                    <div className="flex items-center flex-wrap gap-3 border-t sm:border-0 pt-3 sm:pt-0">
                                      <div
                                        className={`${palette.color} opacity-80`}
                                      >
                                        {palette.icon}
                                      </div>
                                      <span className="text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider">
                                        {leave.name}
                                      </span>
                                      <span className="hidden sm:inline text-slate-200 font-light">
                                        |
                                      </span>
                                      <span className="text-[12px] sm:text-[13px] text-slate-500 font-semibold bg-slate-100 sm:bg-transparent px-2 py-0.5 sm:p-0 rounded-md">
                                        {leave.totalDays}{" "}
                                        {leave.totalDays > 1 ? "days" : "day"}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-[32px] border border-slate-100 shadow-sm relative overflow-hidden">
                              {/* The high-fidelity glow animation */}
                              <div className="absolute inset-0 bg-blue-500 rounded-full blur-[100px] opacity-5 animate-pulse" />

                              {/* The nested icon container with large shadows */}
                              <div className="relative bg-white border border-slate-100 p-8 rounded-[3rem] shadow-2xl mb-6">
                                <div className="bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-400 p-6 rounded-[2.5rem] shadow-inner">
                                  <CalendarDays
                                    size={48}
                                    className="text-white"
                                    strokeWidth={1.5}
                                  />
                                </div>
                              </div>

                              {/* Typography synchronized and corrected */}
                              <h3 className="text-slate-800 font-black text-xl tracking-tight text-center">
                                Everything&apos;s Clear!
                              </h3>
                              <p className="text-slate-400 text-sm mt-2 font-medium text-center">
                                No past leave history found for this period.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                      {showArrowPast && (
                        <button
                          onClick={scrollTogglePast}
                          className="absolute -bottom-6 left-1/2 -translate-x-1/2 p-3 sm:p-3.5 rounded-full shadow-[0_10px_25px_-5px_rgba(59,130,246,0.5)] z-20 bg-gradient-to-br from-indigo-600 to-blue-500 text-white hover:scale-110 transition-transform duration-200 border-2 border-white"
                        >
                          {isAtBottomPast ? (
                            <ChevronUp size={20} />
                          ) : (
                            <ChevronDown size={20} className="animate-bounce" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  <style jsx global>{`
                    .no-scrollbar::-webkit-scrollbar {
                      display: none;
                    }
                    .no-scrollbar {
                      -ms-overflow-style: none;
                      scrollbar-width: none;
                    }
                  `}</style>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
