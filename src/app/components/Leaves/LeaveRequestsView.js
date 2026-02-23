"use client";

import React, { useState, useEffect } from "react";
import { 
  CalendarDays, 
  Eye, 
  Pencil, 
  Trash2, 
  Waves, 
  Palmtree, 
  Briefcase, 
  Stethoscope,
  Loader2,
  AlertCircle,
  Clock,
  CheckCircle2,
  XCircle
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRequests = async () => {
      const loginID = localStorage.getItem("loginID");
      if (!loginID) return;

      try {
        const res = await fetch(`/api/leaves/getrequests?employeeId=${loginID}`);
        const result = await res.json();
        if (result.success) {
          setRequests(result.data);
        }
      } catch (error) {
        console.error("Fetch error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, []);

  const getStatusDetails = (status) => {
    switch (status?.toLowerCase()) {
      case "approved": 
        return { style: "bg-emerald-50 text-emerald-600 border-emerald-100", icon: <CheckCircle2 size={12} /> };
      case "rejected": 
        return { style: "bg-rose-50 text-rose-600 border-rose-100", icon: <XCircle size={12} /> };
      default: 
        return { style: "bg-amber-50 text-amber-600 border-amber-100", icon: <Clock size={12} /> };
    }
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <div className="relative">
          <Loader2 className="animate-spin text-blue-500" size={40} />
          <div className="absolute inset-0 blur-xl bg-blue-400/20 animate-pulse"></div>
        </div>
        <p className="text-slate-400 text-[10px] font-semibold tracking-widest uppercase">Syncing Records...</p>
      </div>
    );
  }

  return (
    <div className="px-4 md:px-10 py-8 space-y-4 bg-[#f8fafc] min-h-screen animate-in fade-in slide-in-from-bottom-4 duration-700 font-sans antialiased">
      
      {/* Modern Header - Minor font refinement */}
      <div className="hidden lg:flex items-center px-8 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em]">
        <div className="w-[280px]">Type & Applied Date</div>
        <div className="flex-1 px-4">Duration Period</div>
        <div className="w-[120px] text-center">Total Time</div>
        <div className="w-[140px] text-center">Status</div>
        <div className="w-[120px] text-right">Actions</div>
      </div>

      <div className="space-y-4">
        {requests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 bg-white rounded-[32px] border border-slate-100 shadow-sm">
            <div className="p-6 bg-slate-50 rounded-full mb-4">
              <AlertCircle className="text-slate-300" size={48} strokeWidth={1.5} />
            </div>
            <h3 className="text-slate-700 font-semibold text-lg">No Applications Found</h3>
            <p className="text-slate-400 text-[13px]">Your leave history will appear here once you apply.</p>
          </div>
        ) : (
          requests.map((req) => {
            const policyName = req.policyDetails?.[0]?.name || "Default";
            const config = LEAVE_CONFIG[policyName] || LEAVE_CONFIG["Default"];
            const statusInfo = getStatusDetails(req.status);

            return (
              <div 
                key={req._id} 
                className="group bg-white border border-slate-200/60 rounded-[20px] px-6 md:px-8 py-5 flex flex-col lg:flex-row lg:items-center justify-between transition-all duration-500 hover:shadow-xl hover:shadow-slate-200/50 hover:-translate-y-1"
              >
                {/* Type & Icon */}
                <div className="flex items-center gap-5 lg:w-[280px] shrink-0">
                  <div className={`p-4 rounded-2xl ${config.bg} ${config.color} transition-transform group-hover:scale-110 duration-500`}>
                    {config.icon}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-semibold text-slate-700 text-[14px] tracking-tight">{policyName} Leave</h4>
                    <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-medium mt-0.5">
                      <CalendarDays size={13} className="opacity-60" />
                      Applied: {formatDate(req.appliedAt)}
                    </div>
                  </div>
                </div>

                {/* Date Range */}
                <div className="mt-4 lg:mt-0 lg:flex-1 lg:px-4">
                  <span className="lg:hidden text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Leave Period</span>
                  <div className="flex items-center gap-2">
                     <span className="text-[13px] font-medium text-slate-600 bg-slate-50 px-3 py-1 rounded-lg">
                       {formatDate(req.fromDate)}
                     </span>
                     <div className="h-[1px] w-3 bg-slate-200" />
                     <span className="text-[13px] font-medium text-slate-600 bg-slate-50 px-3 py-1 rounded-lg">
                       {formatDate(req.toDate)}
                     </span>
                  </div>
                </div>

                {/* Duration */}
                <div className="mt-4 lg:mt-0 lg:w-[120px] lg:text-center shrink-0">
                  <span className="lg:hidden text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Duration</span>
                  <div className="inline-flex flex-col items-center justify-center w-12 h-12 rounded-full border-2 border-blue-50/50 bg-blue-50/30 group-hover:bg-blue-50 transition-colors duration-300">
                    <span className="text-[13px] font-bold text-blue-600 leading-none">
                      {req.totalDays}
                    </span>
                    <span className="text-[7px] font-bold text-blue-400 uppercase mt-0.5 tracking-tighter">Days</span>
                  </div>
                </div>

                {/* Status Badge */}
                <div className="mt-4 lg:mt-0 lg:w-[140px] flex lg:justify-center shrink-0">
                  <div className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[10px] font-bold uppercase tracking-wider transition-colors ${statusInfo.style}`}>
                    {statusInfo.icon}
                    {req.status || 'Pending'}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-6 lg:mt-0 lg:w-[120px] flex justify-end gap-1 border-t lg:border-0 pt-4 lg:pt-0 border-slate-50">
                  <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-300" title="View Details">
                    <Eye size={17} />
                  </button>
                  <button 
                    disabled={req.status?.toLowerCase() !== "pending"} 
                    className="p-2 text-slate-400 hover:text-amber-500 hover:bg-amber-50 rounded-xl transition-all duration-300 disabled:opacity-0" 
                    title="Edit Request"
                  >
                    <Pencil size={17} />
                  </button>
                  <button 
                    disabled={req.status?.toLowerCase() !== "pending"}
                    className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all duration-300 disabled:opacity-0" 
                    title="Cancel Request"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>

              </div>
            );
          })
        )}
      </div>
    </div>
  );
}