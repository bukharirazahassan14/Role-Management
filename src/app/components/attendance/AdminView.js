"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  CheckCircle2,
  XCircle,
  Users,
  AlertTriangle,
  Clock,
  TrendingUp,
  Search,
  Check,
  X,
  Pencil,
  ChevronDown,
  RefreshCw,
} from "lucide-react";

export default function TimeSheet() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [attendanceData, setAttendanceData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchRecords = useCallback(() => {
    setIsLoading(true);
    setTimeout(() => {
      const mockData = [
        { id: 1, name: "Muhammad Ali", dept: "HR", date: "16 Dec 2025", in: "-", out: "-", hrs: "-", status: "Absent", type: "absent", initial: "MA", color: "bg-blue-500" },
        { id: 2, name: "Ahmed Hassan", dept: "Engineering", date: "19 Dec 2025", in: "09:00 AM", out: "06:05 PM", hrs: "9.0h", status: "Present", type: "present", initial: "AH", color: "bg-indigo-500" },
        { id: 3, name: "Sara Khan", dept: "Design", date: "18 Dec 2025", in: "09:45 AM", out: "06:10 PM", hrs: "8.4h", status: "Late", type: "late", initial: "SK", color: "bg-purple-500" },
        { id: 4, name: "Zain Ahmed", dept: "Marketing", date: "17 Dec 2025", in: "09:05 AM", out: "01:30 PM", hrs: "4.4h", status: "Half Day", type: "halfday", initial: "ZA", color: "bg-emerald-500" },
        { id: 5, name: "Omar Farooq", dept: "Engineering", date: "17 Dec 2025", in: "09:15 AM", out: "06:00 PM", hrs: "8.7h", status: "Present", type: "present", initial: "OF", color: "bg-slate-500" },
      ];
      setAttendanceData(mockData);
      setIsLoading(false);
    }, 800);
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const filteredData = useMemo(() => {
    return attendanceData.filter((item) => {
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            item.dept.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === "all" || item.type === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [searchTerm, statusFilter, attendanceData]);

  return (
    <div className="space-y-10 antialiased max-w-[1600px] mx-auto p-2">
      
      {/* TOP STATS CARDS - Permanent Soft Colors */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
        {[
          { label: "Present", val: "22", icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50/60", border: "border-emerald-100" },
          { label: "Absent", val: "4", icon: XCircle, color: "text-rose-600", bg: "bg-rose-50/60", border: "border-rose-100" },
          { label: "Half Days", val: "0", icon: Clock, color: "text-amber-600", bg: "bg-amber-50/60", border: "border-amber-100" },
          { label: "Late", val: "2", icon: AlertTriangle, color: "text-orange-600", bg: "bg-orange-50/60", border: "border-orange-100" },
          { label: "Total Hours", val: "198", suffix: "hrs", icon: TrendingUp, color: "text-indigo-600", bg: "bg-indigo-50/60", border: "border-indigo-100" },
          { label: "Employees", val: "5", icon: Users, color: "text-purple-600", bg: "bg-purple-50/60", border: "border-purple-100" },
        ].map((s, i) => (
          <div key={i} className={`flex flex-col items-center p-6 rounded-[28px] border-2 shadow-sm transition-all duration-300 hover:shadow-md ${s.bg} ${s.border}`}>
            <div className={`w-12 h-12 rounded-2xl bg-white flex items-center justify-center ${s.color} mb-4 shadow-sm`}>
              <s.icon size={20} strokeWidth={2.5} />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-slate-800 leading-none tracking-tight">{s.val}</span>
              {s.suffix && <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">{s.suffix}</span>}
            </div>
            <p className="text-[10px] font-bold text-slate-500 mt-2 uppercase tracking-[0.15em]">{s.label}</p>
          </div>
        ))}
      </div>

      {/* REGULARIZATION SECTION */}
      <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-8 px-1">
          <div className="flex items-center gap-3">
             <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
             <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Pending Regularization</h3>
          </div>
          <span className="px-4 py-1.5 bg-orange-50 text-orange-600 text-[10px] font-bold uppercase tracking-widest rounded-xl border border-orange-100">1 Request</span>
        </div>

        <div className="p-6 bg-indigo-50/40 rounded-[32px] border border-indigo-100 flex flex-col md:flex-row md:items-center justify-between gap-6 group">
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-lg">AH</div>
            <div>
              <h6 className="text-[16px] font-bold text-slate-800 tracking-tight">Ahmed Hassan</h6>
              <p className="text-[11px] font-semibold text-slate-600 mt-1 flex items-center gap-2">
                19 Dec 2025 <span className="w-1 h-1 rounded-full bg-slate-300" /> <span className="text-indigo-600 font-bold">Out-Time Correction: 18:00</span>
              </p>
            </div>
          </div>
          <div className="flex gap-4">
            <button className="flex items-center gap-2 px-6 py-3 bg-white text-emerald-600 text-[11px] font-bold uppercase tracking-widest rounded-2xl border border-emerald-100 hover:bg-emerald-50 transition-all shadow-sm active:scale-95"><Check size={16} strokeWidth={3} /> Approve</button>
            <button className="flex items-center gap-2 px-6 py-3 bg-white text-rose-500 text-[11px] font-bold uppercase tracking-widest rounded-2xl border border-rose-100 hover:bg-rose-50 transition-all shadow-sm active:scale-95"><X size={16} strokeWidth={3} /> Reject</button>
          </div>
        </div>
      </div>

      {/* ATTENDANCE LOG CONTAINER */}
      <div className="bg-white p-8 rounded-[48px] border border-slate-100 shadow-[0_20px_60px_rgb(0,0,0,0.03)]">
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-10 gap-6">
          <div>
            <h3 className="text-2xl font-black text-slate-800 tracking-tight">Attendance Log</h3>
            <div className="flex items-center gap-2 mt-1">
               <div className={`w-2 h-2 rounded-full bg-emerald-400`} />
               <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                {isLoading ? "Syncing database..." : `${filteredData.length} records active`}
               </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="relative group">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search employee..."
                className="pl-12 pr-6 py-4 rounded-[22px] bg-slate-50 text-[13px] outline-none border border-transparent focus:border-indigo-100 focus:bg-white focus:shadow-xl focus:shadow-indigo-500/5 transition-all w-72 text-slate-700 font-bold"
              />
            </div>

            <div className="relative">
              <select 
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="appearance-none pl-6 pr-12 py-4 rounded-[22px] bg-indigo-50 text-indigo-600 text-[11px] font-black uppercase tracking-[0.1em] outline-none border border-indigo-100"
              >
                <option value="all">All Status</option>
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="halfday">Half Day</option>
                <option value="late">Late</option>
              </select>
              <ChevronDown size={16} className="absolute right-5 top-1/2 -translate-y-1/2 text-indigo-400 pointer-events-none" />
            </div>

            <button onClick={fetchRecords} className="w-14 h-14 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-indigo-600 transition-all active:scale-95">
              <RefreshCw size={20} className={isLoading ? "animate-spin text-indigo-500" : ""} />
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-12 px-8 mb-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
            <div className="col-span-4">Employee Details</div>
            <div className="col-span-2">Date</div>
            <div className="col-span-3">Duty Schedule</div>
            <div className="col-span-1">Hours</div>
            <div className="col-span-2 text-right">Status / Action</div>
          </div>

          {isLoading ? (
            <div className="py-24 flex flex-col items-center justify-center gap-4">
              <div className="w-12 h-12 border-4 border-slate-100 border-t-indigo-500 rounded-full animate-spin" />
            </div>
          ) : (
            filteredData.map((row) => (
              <div key={row.id} className={`grid grid-cols-12 items-center px-8 py-5 rounded-[28px] border-2 transition-all duration-300 shadow-sm ${
                row.type === 'present' ? 'bg-emerald-50/50 border-emerald-100/60' :
                row.type === 'absent' ? 'bg-rose-50/50 border-rose-100/60' :
                'bg-amber-50/50 border-amber-100/60'
              }`}>
                <div className="col-span-4 flex items-center gap-5">
                  <div className={`w-12 h-12 rounded-2xl ${row.color} text-white flex items-center justify-center font-black text-sm shadow-md transition-transform duration-300`}>
                    {row.initial}
                  </div>
                  <div>
                    <h6 className="text-[15px] font-bold text-slate-800 tracking-tight">
                      {row.name}
                    </h6>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">
                      {row.dept}
                    </p>
                  </div>
                </div>

                <div className="col-span-2 text-[13px] font-bold text-slate-600 tabular-nums">
                  {row.date}
                </div>

                <div className="col-span-3">
                   <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/80 border border-slate-100 text-[11px] font-bold text-slate-700 shadow-sm`}>
                      <Clock size={14} className="text-indigo-500" />
                      {row.in === "-" ? "Unscheduled" : `${row.in} — ${row.out}`}
                   </div>
                </div>

                <div className="col-span-1 text-[14px] font-black text-slate-800 tabular-nums">
                  {row.hrs === "-" ? "0.0" : row.hrs}
                </div>

                <div className="col-span-2 flex items-center justify-end gap-4">
                  <span className={`min-w-[95px] text-center py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest border bg-white shadow-sm ${
                    row.type === 'present' ? 'text-emerald-600 border-emerald-100' :
                    row.type === 'absent' ? 'text-rose-600 border-rose-100' :
                    'text-orange-600 border-orange-100'
                  }`}>
                    {row.status}
                  </span>
                  <button className="p-3 rounded-2xl bg-white border border-slate-100 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 transition-all active:scale-90 shadow-sm">
                    <Pencil size={16} strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}