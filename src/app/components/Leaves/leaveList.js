"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ShieldCheck,
  TrendingUp,
  Gift,
  Fingerprint,
  Activity,
  Loader2,
  CalendarDays,
  RefreshCcw,
} from "lucide-react";

export default function LeavePolicyConfiguration() {
  const router = useRouter();
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Toast States
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [toastKey, setToastKey] = useState(0);

  // 1️⃣ Fetch Data from API
  const fetchPolicies = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/leave-policy/list");
      const result = await response.json();
      if (result.success) {
        setPolicies(result.data);
      }
    } catch (error) {
      console.error("Error fetching policies:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPolicies();
  }, []);

  // Toast auto-hide logic
  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => setShowToast(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [showToast, toastKey]);

  // 2️⃣ Filter logic for Search
  const filteredPolicies = policies.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const handleAddNewPolicy = () => {
    router.push("/main/LeavePolicy");
  };

  // 3️⃣ Edit Logic
  const handleEditPolicy = (id) => {
    router.push(`/main/EditLeavePolicy?id=${id}`);
  };

  // 🔄 Toggle Status Logic
  const handleToggleStatus = async (id, currentStatus) => {
    const newStatus = currentStatus === "active" ? "inactive" : "active";

    setPolicies((prev) =>
      prev.map((p) => (p._id === id ? { ...p, status: newStatus } : p)),
    );

    try {
      const res = await fetch(`/api/leave-policy/update?id=${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) throw new Error("Failed to update status");

      setToastType("success");
      setToastMessage(
        `Policy ${newStatus === "active" ? "activated" : "deactivated"}`,
      );
      setToastKey((prev) => prev + 1);
      setShowToast(true);
    } catch (err) {
      fetchPolicies(); // Revert on error
    }
  };

  const handleDeletePolicy = async (id) => {
    if (!confirm("Are you sure you want to delete this policy?")) return;

    try {
      const res = await fetch(`/api/leave-policy/update?id=${id}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (res.ok) {
        setToastType("success");
        setToastMessage("Policy deleted successfully");
        setToastKey((prev) => prev + 1);
        setShowToast(true);
        setPolicies((prev) => prev.filter((p) => p._id !== id));
      } else {
        throw new Error(data.error || "Failed to delete");
      }
    } catch (err) {
      setToastType("error");
      setToastMessage(err.message);
      setToastKey((prev) => prev + 1);
      setShowToast(true);
    }
  };

  const handleResetPolicyBalance = async (id) => {
    try {
      const res = await fetch(`/api/leavebalance/reset?id=${id}`, {
        method: "PUT",
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error);

      setToastType("success");
      setToastMessage("Balance reset successfully");
      setToastKey((prev) => prev + 1);
      setShowToast(true);

      fetchPolicies(); // refresh
    } catch (err) {
      setToastType("error");
      setToastMessage(err.message);
      setToastKey((prev) => prev + 1);
      setShowToast(true);
    }
  };

  const getPolicyTheme = (method) => {
    switch (method) {
      case "standard":
        return {
          icon: <ShieldCheck size={18} />,
          color: "text-slate-600",
          bg: "bg-slate-50",
          border: "border-slate-200",
          label: "Standard",
        };
      case "experience_based":
        return {
          icon: <TrendingUp size={18} />,
          color: "text-blue-600",
          bg: "bg-blue-50",
          border: "border-blue-100",
          label: "Experience Based",
        };
      case "grant_based":
        return {
          icon: <Gift size={18} />,
          color: "text-purple-600",
          bg: "bg-purple-50",
          border: "border-purple-100",
          label: "Grant Based",
        };
      case "attendance_based":
        return {
          icon: <Fingerprint size={18} />,
          color: "text-emerald-600",
          bg: "bg-emerald-50",
          border: "border-emerald-100",
          label: "Attendance Based",
        };
      default:
        return {
          icon: <Activity size={18} />,
          color: "text-gray-500",
          bg: "bg-gray-50",
          border: "border-gray-100",
          label: method || "Custom",
        };
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFDFF] p-4 md:p-10 font-sans antialiased text-slate-900 relative">
      {showToast && (
        <div
          key={toastKey}
          className="fixed top-8 left-1/2 -translate-x-1/2 z-[150] animate-in fade-in slide-in-from-top-4 duration-500"
        >
          <div className="bg-white/80 backdrop-blur-2xl border border-white/50 px-6 py-4 rounded-[24px] shadow-[0_20px_40px_rgba(0,0,0,0.08)] flex items-center gap-4">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-white shadow-lg ${toastType === "success" ? "bg-emerald-500 shadow-emerald-500/20" : "bg-red-500 shadow-red-500/20"}`}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="3"
                  d={
                    toastType === "success"
                      ? "M5 13l4 4L19 7"
                      : "M6 18L18 6M6 6l12 12"
                  }
                />
              </svg>
            </div>
            <p className="text-[14px] font-semibold text-[#1C1C1E]">
              {toastMessage}
            </p>
          </div>
        </div>
      )}

      <div className="w-full mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 px-2">
          <div className="relative group flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search
                className="text-slate-400 group-focus-within:text-blue-600 transition-colors"
                size={20}
              />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by name or code..."
              className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-3xl text-sm focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500/40 transition-all shadow-sm"
            />
          </div>

          <button
            onClick={handleAddNewPolicy}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-10 py-4 rounded-3xl text-sm font-bold transition-all duration-300 shadow-xl shadow-blue-100 active:scale-95"
          >
            <Plus size={18} strokeWidth={3} />
            Add New Policy
          </button>
        </div>

        <div className="w-full bg-white rounded-[48px] shadow-[0_40px_100px_rgba(0,0,0,0.03)] border border-slate-100/80 overflow-hidden min-h-[400px]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-50">
                  <th className="px-12 py-8 text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 text-left">
                    Policy Configuration
                  </th>
                  <th className="px-8 py-8 text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 text-left">
                    Billing Type
                  </th>
                  <th className="px-8 py-8 text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 text-left">
                    Rule Basis
                  </th>
                  <th className="px-8 py-8 text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 text-center">
                    Status
                  </th>
                  <th className="px-12 py-8 text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {loading ? (
                  <tr>
                    <td
                      colSpan="5"
                      className="py-20 text-center text-slate-400"
                    >
                      <div className="flex flex-col items-center gap-3">
                        <Loader2
                          className="animate-spin text-blue-500"
                          size={32}
                        />
                        <span className="text-[10px] font-black uppercase tracking-widest">
                          Loading Records...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : filteredPolicies.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="p-8">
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
                        <h3 className="text-slate-800 font-black text-xl tracking-tight text-center">
                          No Policies Found
                        </h3>
                        <p className="text-slate-400 text-[11px] font-bold uppercase tracking-widest mt-2 text-center">
                          There are no leave policies assigned to your profile
                          yet
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredPolicies.map((policy) => {
                    const theme = getPolicyTheme(policy.calculationMethod);

                    // ✅ LOGIC FOR RESET BUTTON STATUS
                    const today = new Date();
                    const resetDate = policy.resetConfiguration?.resetDate
                      ? new Date(policy.resetConfiguration.resetDate)
                      : null;
                    const isResetEnabled = policy.resetConfiguration?.isEnabled;
                    const canReset =
                      isResetEnabled && resetDate && today >= resetDate;

                    return (
                      <tr
                        key={policy._id}
                        className="group hover:bg-blue-50/10 transition-colors duration-300"
                      >
                        <td className="px-12 py-8">
                          <div className="flex flex-col">
                            <span className="text-[16px] font-bold text-slate-800 tracking-tight leading-tight">
                              {policy.name}
                            </span>
                            <div className="flex items-center gap-1.5 mt-1.5">
                              <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter bg-slate-100 px-1.5 py-0.5 rounded">
                                CODE:
                              </span>
                              <span className="text-[11px] font-bold text-blue-600 tracking-widest">
                                {policy.code}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="px-8 py-8">
                          <span
                            className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border ${policy.type === "paid" ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-slate-100 text-slate-500 border-slate-200"}`}
                          >
                            {policy.type}
                          </span>
                        </td>

                        <td className="px-8 py-8">
                          <div
                            className={`inline-flex items-center gap-3 px-4 py-2 rounded-2xl border ${theme.bg} ${theme.border} ${theme.color}`}
                          >
                            <div className="opacity-90">{theme.icon}</div>
                            <span className="text-[10px] font-black uppercase tracking-wider">
                              {theme.label}
                            </span>
                          </div>
                        </td>

                        <td className="px-8 py-8">
                          <div className="flex justify-center">
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                className="sr-only peer"
                                checked={policy.status === "active"}
                                onChange={() =>
                                  handleToggleStatus(policy._id, policy.status)
                                }
                              />
                              <div className="w-12 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600 shadow-inner"></div>
                            </label>
                          </div>
                        </td>

                        <td className="px-12 py-8 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleEditPolicy(policy._id)}
                              className="group/btn flex items-center gap-2 px-4 py-2.5 text-blue-600 bg-white border border-slate-200 hover:border-blue-600 hover:bg-blue-600 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 shadow-sm cursor-pointer"
                            >
                              <Pencil
                                size={14}
                                className="group-hover/btn:scale-110 transition-transform"
                              />
                              Edit
                            </button>

                            {/* MODERN RESET BALANCE BUTTON - UPDATED WITH DISABLED LOGIC */}
                            <button
                              disabled={!canReset}
                              onClick={() =>
                                handleResetPolicyBalance(policy._id)
                              }
                              className={`group/btn flex items-center gap-2 px-4 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm 
                                ${
                                  canReset
                                    ? "text-amber-600 bg-white border border-slate-200 hover:border-amber-500 hover:bg-amber-500 hover:text-white cursor-pointer active:scale-95"
                                    : "text-slate-300 bg-slate-50 border border-slate-100 cursor-not-allowed opacity-60"
                                }`}
                              title={
                                canReset
                                  ? "Reset Policy Balance"
                                  : `Available on or after ${resetDate?.toLocaleDateString() || "N/A"}`
                              }
                            >
                              <RefreshCcw
                                size={14}
                                className={`${canReset ? "group-hover/btn:rotate-180 transition-transform duration-500" : ""}`}
                              />
                              Reset
                            </button>

                            <button
                              onClick={() => handleDeletePolicy(policy._id)}
                              className="group/btn flex items-center gap-2 px-4 py-2.5 text-rose-500 bg-white border border-slate-200 hover:border-rose-600 hover:bg-rose-600 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 shadow-sm cursor-pointer"
                            >
                              <Trash2
                                size={14}
                                className="group-hover/btn:rotate-12 transition-transform"
                              />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="px-12 py-6 bg-slate-50/30 border-t border-slate-50 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-2 h-2 rounded-full ${loading ? "bg-amber-400" : "bg-blue-500"} animate-pulse`}
              />
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                {loading ? "Syncing with Cloud..." : "Database Synchronized"}
              </p>
            </div>
            <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest text-right">
              Total Policies: {policies.length}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
