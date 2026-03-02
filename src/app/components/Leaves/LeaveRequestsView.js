"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { 
  CalendarDays, Eye, Pencil, Trash2, Waves, Palmtree, Briefcase, Stethoscope,
  Loader2, AlertCircle, Clock, CheckCircle2, XCircle, ArrowLeft, X,
  ChevronRight, Calendar, Mail, FileText, FileBarChart, Send, ChevronDown, ChevronUp
} from "lucide-react";

const LEAVE_CONFIG = {
  "Sick": { color: "text-cyan-600", bg: "bg-cyan-50", icon: <Waves size={18} /> },
  "Annual": { color: "text-emerald-600", bg: "bg-emerald-50", icon: <Palmtree size={18} /> },
  "Casual": { color: "text-amber-600", bg: "bg-amber-50", icon: <Briefcase size={18} /> },
  "Medical": { color: "text-rose-600", bg: "bg-rose-50", icon: <Stethoscope size={18} /> },
  "Default": { color: "text-blue-600", bg: "bg-blue-50", icon: <CalendarDays size={18} /> }
};

export default function LeaveRequestsView() {
  const [requests, setRequests] = useState([]);
  const [leaveBalances, setLeaveBalances] = useState([]);
  const [loading, setLoading] = useState(true);

  // View States
  const [isApplying, setIsApplying] = useState(false);
  const [isViewOnly, setIsViewOnly] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null); 
  
  // Scroll Logic States
  const scrollRef = useRef(null);
  const [showArrow, setShowArrow] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(false);

  // Toast State
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });

  // Form States
  const [selectedLeaveType, setSelectedLeaveType] = useState("");
  const [fromDate, setFromDate] = useState(new Date().toISOString().split('T')[0]);
  const [toDate, setToDate] = useState(new Date().toISOString().split('T')[0]);
  const [teamEmail, setTeamEmail] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    fetchRequests();
    fetchBalances();
  }, []);

  // Monitor list length for scroll arrow
  useEffect(() => {
    if (requests.length > 7) {
      setShowArrow(true);
    } else {
      setShowArrow(false);
    }
  }, [requests]);

  const handleScroll = () => {
    if (scrollRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
      setIsAtBottom(scrollTop + clientHeight >= scrollHeight - 10);
    }
  };

  const scrollToggle = () => {
    if (scrollRef.current) {
      if (isAtBottom) {
        scrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
      }
    }
  };

  const showNotification = (msg, type = "success") => {
    setToast({ show: true, message: msg, type });
    setTimeout(() => setToast({ show: false, message: "", type: "success" }), 3000);
  };

  const fetchRequests = async () => {
    const loginID = localStorage.getItem("loginID");
    if (!loginID) return;
    try {
      const res = await fetch(`/api/leaves/getrequests?employeeId=${loginID}`);
      const result = await res.json();
      if (result.success) setRequests(result.data);
    } catch (error) { 
      console.error("Fetch error:", error); 
    } finally { 
      setLoading(false); 
    }
  };

  const fetchBalances = async () => {
    const loginID = localStorage.getItem("loginID");
    if (!loginID) return;
    try {
      const res = await fetch(`/api/leavebalance/customize?employeeId=${loginID}`);
      const result = await res.json();
      if (result.success) setLeaveBalances(result.data);
    } catch (error) { 
      console.error("Balance fetch error:", error); 
    }
  };

  const activePolicy = useMemo(() => {
    return leaveBalances.find(b => b.leavePolicyId === selectedLeaveType) || null;
  }, [selectedLeaveType, leaveBalances]);

  const currentActiveBalance = useMemo(() => {
    if (!activePolicy) return 0;
    const pendingDays = requests
      .filter(r => 
        r.leavePolicyId === selectedLeaveType && 
        r.status?.toLowerCase() === "approved"
      )
      .reduce((sum, r) => sum + (r.totalDays || 0), 0);
    return activePolicy.balance - pendingDays;
  }, [activePolicy, selectedLeaveType, requests]);

  const dynamicRows = useMemo(() => {
    const start = new Date(fromDate);
    const end = new Date(toDate);
    const list = [];
    if (isNaN(start) || isNaN(end) || start > end) return [];
    let current = new Date(start);
    while (current <= end) {
      const dayName = current.toLocaleDateString("en-US", { weekday: "short" });
      const dateStr = current.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
      const isWeekend = current.getDay() === 0 || current.getDay() === 6;
      list.push({ display: `${dayName} ${dateStr}`, isWeekend, type: isWeekend ? "Weekend" : "Full Day" });
      current.setDate(current.getDate() + 1);
    }
    return list;
  }, [fromDate, toDate]);

  const calculatedDays = useMemo(() => {
    return dynamicRows.filter((r) => !r.isWeekend).length;
  }, [dynamicRows]);

  const handleOpenCard = (req, viewMode = false) => {
    setEditingId(req?._id || null);
    setSelectedLeaveType(req?.leavePolicyId || "");
    setFromDate(req?.fromDate?.split('T')[0] || new Date().toISOString().split('T')[0]);
    setToDate(req?.toDate?.split('T')[0] || new Date().toISOString().split('T')[0]);
    setTeamEmail(req?.teamEmail || "");
    setReason(req?.reason || "");
    setIsViewOnly(viewMode);
    setIsApplying(true);
  };

  const handleDelete = async (requestId) => {
    if (!confirm("Are you sure you want to delete this pending request?")) return;
    try {
      const res = await fetch(`/api/leaves/requestleave?requestId=${requestId}`, { method: "DELETE" });
      const result = await res.json();
      if (result.success) {
        showNotification("Request deleted successfully");
        fetchRequests();
      } else {
        showNotification(result.error || "Failed to delete", "error");
      }
    } catch (error) {
      showNotification("Network error occurred", "error");
    }
  };

  const handleSubmit = async () => {
    const loginID = localStorage.getItem("loginID");
    if (calculatedDays > currentActiveBalance && !editingId) {
      return showNotification("Insufficient balance", "error");
    }
    setIsSubmitting(true);
    const payload = {
      requestId: editingId,
      employeeId: loginID,
      leavePolicyId: selectedLeaveType,
      fromDate,
      toDate,
      totalDays: calculatedDays,
      teamEmail,
      reason,
      details: dynamicRows
    };
    try {
      const method = editingId ? "PUT" : "POST";
      const response = await fetch("/api/leaves/requestleave", {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (result.success) {
        showNotification(editingId ? "Update Successful!" : "Request Submitted!");
        setIsApplying(false);
        fetchRequests();
      } else {
        showNotification(result.error || "Something went wrong", "error");
      }
    } catch (error) {
      showNotification("Submission error", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusDetails = (status) => {
    switch (status?.toLowerCase()) {
      case "approved": return { style: "bg-emerald-50 text-emerald-600 border-emerald-100", icon: <CheckCircle2 size={12} /> };
      case "rejected": return { style: "bg-rose-50 text-rose-600 border-rose-100", icon: <XCircle size={12} /> };
      default: return { style: "bg-amber-50 text-amber-600 border-amber-100", icon: <Clock size={12} /> };
    }
  };

  const formatDate = (dateStr) => {
    if(!dateStr) return "---";
    return new Date(dateStr).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Loader2 className="animate-spin text-blue-500" size={40} />
        <p className="text-slate-400 text-[10px] font-semibold tracking-widest uppercase">Syncing Records...</p>
      </div>
    );
  }

  return (
    <div className="relative font-sans antialiased">
      {toast.show && (
        <div className={`fixed top-10 right-10 z-[100] flex items-center gap-3 px-6 py-4 rounded-2xl shadow-2xl border animate-in slide-in-from-right-10 duration-300 ${
          toast.type === "success" ? "bg-white border-emerald-100 text-emerald-600" : "bg-white border-rose-100 text-rose-600"
        }`}>
          {toast.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span className="text-[13px] font-bold">{toast.message}</span>
        </div>
      )}

      {isApplying ? (
        <div className="min-h-screen bg-[#f1f2f4] p-3 md:p-6 lg:p-10 animate-in slide-in-from-bottom duration-500">
          <style dangerouslySetInnerHTML={{ __html: `input[type="date"]::-webkit-calendar-picker-indicator { background: transparent; bottom: 0; color: transparent; cursor: pointer; height: auto; left: 0; position: absolute; right: 0; top: 0; width: auto; }` }} />
          <div className="max-w-[1400px] mx-auto bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col min-h-[90vh] overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
              <div className="flex items-center gap-4">
                <button onClick={() => setIsApplying(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors">
                  <ArrowLeft size={20} />
                </button>
                <h2 className="text-xl font-bold text-slate-800 tracking-tight">
                  {isViewOnly ? "View Leave" : editingId ? "Edit Leave Request" : "Apply Leave"}
                </h2>
              </div>
              <button onClick={() => setIsApplying(false)} className="p-2 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-full transition-all">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 flex flex-col lg:flex-row bg-[#F8FAFC]">
              <div className="flex-1 p-6 md:p-10 space-y-8 overflow-y-auto max-h-[calc(100vh-200px)]">
                <div className="space-y-3">
                  <label className="text-[13px] font-bold text-slate-700 ml-1">Leave type <span className="text-rose-500">*</span></label>
                  <div className="relative">
                    <select disabled={isViewOnly} value={selectedLeaveType} onChange={(e) => setSelectedLeaveType(e.target.value)} className="w-full pl-4 pr-10 py-3 bg-white border border-slate-200 rounded-xl text-[14px] text-slate-600 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none appearance-none shadow-sm transition-all">
                      <option value="" disabled>Select leave type</option>
                      {leaveBalances.map((item) => (
                        <option key={item._id} value={item.leavePolicyId}>{item.name}</option>
                      ))}
                    </select>
                    <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 rotate-90" size={16} />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[13px] font-bold text-slate-700 ml-1">Date <span className="text-rose-500">*</span></label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="relative flex items-center bg-white border border-slate-200 rounded-xl p-3 shadow-sm group transition-all">
                      <input type="date" disabled={isViewOnly} value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full outline-none text-[14px] text-slate-600 bg-transparent relative z-10" />
                      <Calendar size={18} className="text-slate-300 group-hover:text-blue-500 transition-colors" />
                    </div>
                    <div className="relative flex items-center bg-white border border-slate-200 rounded-xl p-3 shadow-sm group transition-all">
                      <input type="date" disabled={isViewOnly} value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-full outline-none text-[14px] text-slate-600 bg-transparent relative z-10" />
                      <Calendar size={18} className="text-slate-300 group-hover:text-blue-500 transition-colors" />
                    </div>
                  </div>

                  <div className="mt-4 border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-sm">
                    {dynamicRows.map((row, idx) => (
                      <div key={idx} className="flex items-center justify-between p-4 border-b last:border-0 border-slate-50 hover:bg-slate-50/50 transition-colors">
                        <span className={`text-[13px] font-medium ${row.isWeekend ? "text-slate-400 italic" : "text-slate-600"}`}>{row.display}</span>
                        <select disabled={isViewOnly || row.isWeekend} className="text-[13px] font-bold text-slate-700 bg-slate-100/50 px-3 py-1.5 rounded-lg outline-none border border-transparent">
                          <option>{row.type}</option>
                          {!row.isWeekend && <option>Half Day</option>}
                        </select>
                      </div>
                    ))}
                    <div className="bg-slate-50 p-4 flex justify-between items-center">
                      <span className="text-[13px] font-bold text-slate-500">Total</span>
                      <span className="text-[13px] font-bold text-blue-600">{calculatedDays} Day(s)</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[13px] font-bold text-slate-700 ml-1">Team Email ID</label>
                  <div className="flex items-center bg-white border border-slate-200 rounded-xl p-3 shadow-sm transition-all">
                    <Mail size={18} className="text-slate-300 mr-3" />
                    <input type="text" placeholder="Enter team email" disabled={isViewOnly} value={teamEmail} onChange={(e) => setTeamEmail(e.target.value)} className="w-full outline-none text-[14px] text-slate-600 bg-transparent" />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[13px] font-bold text-slate-700 ml-1">Reason for leave</label>
                  <div className="flex bg-white border border-slate-200 rounded-2xl p-4 shadow-sm transition-all">
                    <FileText size={18} className="text-slate-300 mr-3 mt-1" />
                    <textarea rows="3" placeholder="Explain your reason here..." disabled={isViewOnly} value={reason} onChange={(e) => setReason(e.target.value)} className="w-full outline-none text-[14px] text-slate-600 bg-transparent resize-none"></textarea>
                  </div>
                </div>
              </div>

              <div className="w-full lg:w-[380px] bg-white border-l border-slate-100 p-6 space-y-6">
                <div className="bg-blue-50/50 border border-blue-100 rounded-3xl p-6 space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-blue-100/50">
                    <span className="text-[13px] font-bold text-slate-700">As on <span className="font-medium text-slate-500">{formatDate(fromDate)}</span></span>
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-tighter">Day(s)</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[13px] text-slate-600">Available balance</span>
                    <span className="text-[15px] font-bold text-emerald-500">{currentActiveBalance}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[13px] text-slate-600">Current booking</span>
                    <span className="text-[15px] font-bold text-slate-800">{calculatedDays}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-blue-100/50">
                    <span className="text-[13px] font-bold text-blue-600">Balance after booking</span>
                    <span className="text-[15px] font-black text-blue-600">{currentActiveBalance - calculatedDays}</span>
                  </div>
                </div>

                <div className="bg-slate-50/50 border border-slate-100 rounded-3xl p-6 space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200/50">
                    <span className="text-[13px] font-bold text-slate-700">As on <span className="font-medium text-slate-500">{activePolicy?.expirationDate ? formatDate(activePolicy.expirationDate) : 'End of Year'}</span></span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[13px] text-slate-600">Estimated balance</span>
                    <span className="text-[15px] font-bold text-slate-800">{currentActiveBalance - calculatedDays}</span>
                  </div>
                </div>

                <button className="w-full flex items-center justify-center gap-2 py-3 border-2 border-blue-100 text-blue-500 font-bold text-[13px] rounded-2xl hover:bg-blue-50 transition-all">
                  <FileBarChart size={18} /> View Leave Report
                </button>
              </div>
            </div>

            <div className="p-6 bg-white border-t border-slate-100 flex items-center justify-between">
              <button onClick={() => setIsApplying(false)} className="px-8 py-3 rounded-xl font-bold text-slate-400 hover:bg-slate-50 transition-all">Cancel</button>
              {!isViewOnly && (
                <button onClick={handleSubmit} disabled={isSubmitting} className="flex items-center gap-2 bg-[#1E90FF] hover:bg-blue-600 text-white px-10 py-3 rounded-xl font-bold text-[14px] shadow-lg transition-all">
                  {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                  {isSubmitting ? "Submitting..." : editingId ? "Update Request" : "Submit Request"}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="px-4 md:px-10 py-8 bg-[#f8fafc] min-h-screen animate-in fade-in duration-700 relative">
          <div className="hidden lg:flex items-center px-8 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em]">
            <div className="w-[280px]">Type & Applied Date</div>
            <div className="flex-1 px-4">Duration Period</div>
            <div className="w-[120px] text-center">Total Time</div>
            <div className="w-[140px] text-center">Status</div>
            <div className="w-[120px] text-right">Actions</div>
          </div>

          <div className="relative group/container">
            <div 
              ref={scrollRef}
              onScroll={handleScroll}
              className="space-y-4 max-h-[750px] overflow-y-auto no-scrollbar scroll-smooth pr-2"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {requests.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 bg-white rounded-[32px] border border-slate-100 shadow-sm relative overflow-hidden">
                   <div className="absolute inset-0 bg-blue-500 rounded-full blur-[100px] opacity-5 animate-pulse" />
                   <div className="relative bg-white border border-slate-100 p-8 rounded-[3rem] shadow-2xl mb-6">
                     <div className="bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-400 p-6 rounded-[2rem] shadow-inner">
                        <CalendarDays size={48} className="text-white" strokeWidth={1.5} />
                     </div>
                   </div>
                   <h3 className="text-slate-800 font-black text-xl tracking-tight">Everything&apos;s Clear!</h3>
                   <p className="text-slate-400 text-sm mt-2 font-medium">No leave applications found in your history.</p>
                </div>
              ) : (
                requests.map((req) => {
                  const policyName = req.policy?.name || "Default";
                  const config = LEAVE_CONFIG[policyName] || LEAVE_CONFIG["Default"];
                  const statusInfo = getStatusDetails(req.status);

                  return (
                    <div key={req._id} className="group bg-white border border-slate-200/60 rounded-[24px] px-6 md:px-8 py-5 flex flex-col lg:flex-row lg:items-center justify-between transition-all duration-500 hover:shadow-[0_20px_50px_rgba(0,0,0,0.04)] hover:-translate-y-1">
                      <div className="flex items-center gap-5 lg:w-[280px] shrink-0">
                        <div className={`p-4 rounded-2xl ${config.bg} ${config.color} transition-all group-hover:scale-110 group-hover:rotate-3 duration-500 shadow-sm`}>
                          {config.icon}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-800 text-[15px] tracking-tight">{policyName}</h4>
                          <div className="text-slate-400 text-[11px] font-semibold mt-0.5 flex items-center gap-1.5">
                            <Clock size={10} /> Applied: {formatDate(req.appliedAt)}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 lg:mt-0 lg:flex-1 lg:px-4 flex items-center gap-3">
                         <div className="flex flex-col">
                            <span className="text-[10px] uppercase font-bold text-slate-300 tracking-wider ml-1 mb-1">From</span>
                            <span className="text-[13px] font-bold text-slate-600 bg-slate-50 border border-slate-100 px-4 py-2 rounded-xl shadow-sm">{formatDate(req.fromDate)}</span>
                         </div>
                         <div className="mt-5 h-[2px] w-6 bg-gradient-to-r from-slate-100 via-slate-200 to-slate-100 rounded-full" />
                         <div className="flex flex-col">
                            <span className="text-[10px] uppercase font-bold text-slate-300 tracking-wider ml-1 mb-1">To</span>
                            <span className="text-[13px] font-bold text-slate-600 bg-slate-50 border border-slate-100 px-4 py-2 rounded-xl shadow-sm">{formatDate(req.toDate)}</span>
                         </div>
                      </div>

                      <div className="mt-4 lg:mt-0 lg:w-[120px] lg:text-center shrink-0">
                        <div className="inline-flex flex-col items-center justify-center w-16 h-16 rounded-[22px] border-2 border-blue-50 bg-gradient-to-b from-blue-50/50 to-white shadow-sm transition-transform group-hover:scale-105">
                          <span className="text-[16px] font-black text-blue-600 leading-none">{req.totalDays}</span>
                          <span className="text-[9px] font-bold text-blue-400 uppercase mt-1 tracking-widest">Days</span>
                        </div>
                      </div>

                      <div className="mt-4 lg:mt-0 lg:w-[140px] flex lg:justify-center shrink-0">
                        <div className={`flex items-center gap-2 px-4 py-2 rounded-full border text-[10px] font-black uppercase tracking-widest shadow-sm transition-all ${statusInfo.style}`}>
                          {statusInfo.icon}{req.status || 'Pending'}
                        </div>
                      </div>

                      <div className="mt-6 lg:mt-0 lg:w-[120px] flex justify-end gap-2 border-t lg:border-0 pt-4 lg:pt-0 border-slate-50">
                        <button onClick={() => handleOpenCard(req, true)} className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 hover:shadow-inner rounded-xl transition-all duration-300"><Eye size={18} /></button>
                        <button onClick={() => handleOpenCard(req, false)} disabled={req.status?.toLowerCase() !== "pending"} className="p-2.5 text-slate-400 hover:text-amber-500 hover:bg-amber-50 hover:shadow-inner rounded-xl transition-all duration-300 disabled:opacity-0"><Pencil size={18} /></button>
                        <button onClick={() => handleDelete(req._id)} disabled={req.status?.toLowerCase() !== "pending"} className="p-2.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 hover:shadow-inner rounded-xl transition-all duration-300 disabled:opacity-0"><Trash2 size={18} /></button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* FLOATING SCROLL BUTTON */}
            {showArrow && (
              <button
                onClick={scrollToggle}
                className="absolute -bottom-6 left-1/2 -translate-x-1/2 p-3 sm:p-3.5 rounded-full shadow-[0_10px_25px_-5px_rgba(59,130,246,0.5)] z-20 bg-gradient-to-br from-indigo-600 to-blue-500 text-white hover:scale-110 active:scale-95 transition-all duration-300 border-2 border-white cursor-pointer"
              >
                {isAtBottom ? (
                  <ChevronUp size={22} strokeWidth={2.5} />
                ) : (
                  <ChevronDown size={22} strokeWidth={2.5} className="animate-bounce" />
                )}
              </button>
            )}
          </div>
        </div>
      )}

      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}