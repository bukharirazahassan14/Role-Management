"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Search,
  Download,
  Settings2,
  History,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Loader2,
  X,
  Save,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

export default function LeaveBalance() {
  const [leaveData, setLeaveData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [historyLeaveTypes, setHistoryLeaveTypes] = useState([]);
  const [selectedHistoryLeaveType, setSelectedHistoryLeaveType] = useState("");

  // SEPARATED STATES TO FIX BINDING ISSUE
  const [customizeData, setCustomizeData] = useState([]); // Specifically for the Adjustment Drawer
  const [historyData, setHistoryData] = useState([]); // Specifically for the History Drawer

  const [expandedId, setExpandedId] = useState(null);
  const currentYear = new Date().getFullYear();
  const [period, setPeriod] = useState({
    from: `${currentYear}-01-01`,
    to: `${currentYear}-12-31`,
  });
  const [adjustments, setAdjustments] = useState({});
  const scrollRef = useRef(null);

  // --- CUSTOM NOTIFICATION STATE ---
  const [notification, setNotification] = useState({
    show: false,
    message: "",
    type: "",
  });

  const showMsg = (msg, type = "success") => {
    setNotification({ show: true, message: msg, type });
    setTimeout(
      () => setNotification({ show: false, message: "", type: "" }),
      4000,
    );
  };

  const recordsPerPage = 7;

  // --- API FETCHING ---
  const fetchLeaves = useCallback(async () => {
    try {
      const response = await fetch("/api/leavebalance");
      const result = await response.json();
      if (result.success) setLeaveData(result.data);
    } catch (error) {
      console.error("Error loading leave data:", error);
      showMsg("Failed to load leave data", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  useEffect(() => {
    const fetchLeaveTypes = async () => {
      try {
        const res = await fetch("/api/leavehistory/leavetype");
        const data = await res.json();
        if (data.success) {
          setHistoryLeaveTypes(data.data);
        }
      } catch (error) {
        console.error("Error fetching leave types:", error);
      }
    };

    fetchLeaveTypes();
  }, []);

  const getInitials = (name) => {
    if (!name) return "??";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2)
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    return name.substring(0, 2).toUpperCase();
  };

  const leaveTypes = leaveData.length
    ? Object.keys(leaveData[0]).filter(
        (k) => !["name", "jd", "_id"].includes(k),
      )
    : [];

  const filteredData = leaveData.filter((item) =>
    item.name?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const indexOfLastRecord = currentPage * recordsPerPage;
  const indexOfFirstRecord = indexOfLastRecord - recordsPerPage;
  const currentRecords = filteredData.slice(
    indexOfFirstRecord,
    indexOfLastRecord,
  );
  const totalPages = Math.ceil(filteredData.length / recordsPerPage);

  const handleScroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = 350;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const openDrawer = async (user) => {
    setSelectedUser(user);
    setIsDrawerOpen(true);
    setCustomizeData([]); // Reset the specific customize state

    if (user && user._id) {
      try {
        const response = await fetch(
          `/api/leavebalance/customize?employeeId=${user._id}`,
        );
        const result = await response.json();
        if (result.success) {
          setCustomizeData(result.data); // Update customize state
        }
      } catch (error) {
        console.error("Error fetching customize data:", error);
        showMsg("Error fetching user data", "error");
      }
    }
  };

  const closeDrawer = () => setIsDrawerOpen(false);

  const handleUpdate = async (row) => {
    const data = adjustments[row._id];

    if (!data || !data.value) {
      showMsg("Please enter adjustment value", "error");
      return;
    }

    try {
      const response = await fetch("/api/leavebalance/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          employeeId: selectedUser._id,
          leavePolicyId: row.leavePolicyId,
          type: data.type || "Adjusted",
          value: data.value,
          reason: data.reason || "",
          leaveBalanceId: row._id,
        }),
      });

      const result = await response.json();

      if (result.success) {
        showMsg("Balance updated successfully!", "success");
        setAdjustments({});
        await fetchLeaves();
        openDrawer(selectedUser);
      } else {
        showMsg(result.error || "Update failed", "error");
      }
    } catch (error) {
      console.error("Update error:", error);
      showMsg("Connection error", "error");
    }
  };

  // FIXED: Ensure fetcher explicitly handles leaveType
  const fetchHistoryData = useCallback(
    async (userId, leaveType, fromDate, toDate) => {
      if (!userId || !leaveType) return;
      try {
        const res = await fetch("/api/leavehistory", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            employeeId: userId,
            from: fromDate,
            to: toDate,
            leaveType: leaveType,
          }),
        });
        const result = await res.json();
        setHistoryData(result.data || []);
      } catch (err) {
        console.error("Failed to fetch history:", err);
        setHistoryData([]);
      }
    },
    [],
  );

  // FIXED: Proper variable ordering and logging
  const openHistory = (row) => {
    setSelectedUser(row);

    // Set default leave type AFTER leave types are loaded
    if (historyLeaveTypes.length > 0) {
      setSelectedHistoryLeaveType(historyLeaveTypes[0].name);
    }

    setIsHistoryOpen(true);
  };

  useEffect(() => {
    if (isHistoryOpen && selectedUser?._id && selectedHistoryLeaveType) {
      fetchHistoryData(
        selectedUser._id,
        selectedHistoryLeaveType,
        period.from,
        period.to,
      );
    }
  }, [
    isHistoryOpen,
    selectedUser,
    selectedHistoryLeaveType,
    period.from,
    period.to,
    fetchHistoryData,
  ]);

  const closeHistory = () => setIsHistoryOpen(false);
  const toggleExpand = (index) =>
    setExpandedId(expandedId === index ? null : index);

  if (loading)
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-[#FDFDFF] gap-4">
        <Loader2 className="animate-spin text-blue-600" size={40} />
        <p className="text-slate-400 font-medium animate-pulse">
          Syncing leave balances...
        </p>
      </div>
    );

  return (
    <div className="flex flex-col h-screen w-full bg-[#FDFDFF] font-sans text-slate-900 relative">
      {/* ================= BUILT-IN NOTIFICATION POPUP ================= */}
      {notification.show && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[10001] animate-in fade-in slide-in-from-top-4 duration-300">
          <div
            className={`flex items-center gap-3 px-6 py-4 rounded-3xl shadow-2xl border ${
              notification.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {notification.type === "success" ? (
              <CheckCircle2 size={20} />
            ) : (
              <AlertCircle size={20} />
            )}
            <span className="text-sm font-bold">{notification.message}</span>
          </div>
        </div>
      )}

      {/* ================= CUSTOMIZE PANEL ================= */}
      <div
        className={`fixed inset-0 z-[9999] ${isDrawerOpen ? "visible" : "invisible"}`}
      >
        <div
          onClick={closeDrawer}
          className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-500 ${isDrawerOpen ? "opacity-100" : "opacity-0"}`}
        />
        <div
          className={`absolute right-0 top-0 h-full w-full sm:w-full md:w-[88%] lg:w-[88%] xl:w-[82%] bg-white/90 backdrop-blur-3xl border-l border-slate-200/40 shadow-[0_25px_70px_rgba(0,0,0,0.2)] transition-transform duration-500 ease-out flex flex-col ${isDrawerOpen ? "translate-x-0" : "translate-x-full"}`}
        >
          {/* Header */}
          <div className="px-6 sm:px-4 py-5 border-b border-slate-200/40 bg-white/70 backdrop-blur-xl flex items-center justify-between sticky top-0 z-20">
            <div className="flex items-center gap-3 sm:gap-2">
              <div className="p-3 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg">
                <Settings2 size={18} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Customize Balance
                </h2>
                <p className="text-sm text-slate-500">
                  Manage employee leave allocation
                </p>
              </div>
            </div>
            <button
              onClick={closeDrawer}
              className="p-2 rounded-full hover:bg-slate-200/50 transition-all"
            >
              <X size={22} />
            </button>
          </div>
          {/* Body */}
          <div className="flex-1 overflow-y-auto px-6 sm:px-4 py-6 space-y-6">
            <div className="bg-white/80 backdrop-blur-xl border border-slate-200/40 rounded-3xl p-6 shadow-md hover:shadow-lg transition-all duration-300">
              <div className="flex items-center gap-4 sm:gap-3">
                <div className="size-16 sm:size-14 rounded-3xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xl sm:text-lg font-semibold shadow-lg transition-transform duration-300 hover:scale-105">
                  {getInitials(selectedUser?.name)}
                </div>
                <div>
                  <h3 className="text-xl sm:text-lg font-semibold text-slate-900">
                    {selectedUser?.name}
                  </h3>
                  <p className="text-sm sm:text-xs text-slate-500">
                    {selectedUser?.jd}
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-white/80 backdrop-blur-xl border border-slate-200/40 rounded-3xl overflow-x-auto shadow-md hover:shadow-lg transition-all duration-300">
              <table className="w-full min-w-[600px] text-left">
                <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200/40">
                  <tr className="text-sm text-slate-500">
                    <th className="px-4 py-3 font-medium">Leave Type</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium text-center">
                      Current
                    </th>
                    <th className="px-4 py-3 font-medium">Adjustment</th>
                    <th className="px-4 py-3 font-medium text-center">New</th>
                    <th className="px-4 py-3 font-medium">Reason</th>
                    <th className="px-4 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/30">
                  {customizeData.map((row, idx) => (
                    <tr
                      key={row._id || idx}
                      className="hover:bg-blue-50/40 transition-all duration-200"
                    >
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {row.name}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          readOnly
                          defaultValue={row.date}
                          className="w-38 sm:w-38 px-3 py-2 rounded-xl bg-white border border-slate-200 focus:ring-2 focus:ring-blue-500/30 outline-none transition-all duration-200"
                        />
                      </td>
                      <td className="px-4 py-3 text-center font-semibold text-slate-400">
                        {row.balance}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={adjustments[row._id]?.type || "Adjusted"}
                          onChange={(e) =>
                            setAdjustments((prev) => ({
                              ...prev,
                              [row._id]: {
                                ...prev[row._id],
                                type: e.target.value,
                              },
                            }))
                          }
                          className="w-32 sm:w-28 px-3 py-2 rounded-xl bg-white border border-slate-200 focus:ring-2 focus:ring-blue-500/30 outline-none transition-all duration-200"
                        >
                          <option>Accrued</option>
                          <option>Used</option>
                          <option>Adjusted</option>
                        </select>
                      </td>

                      <td className="px-4 py-3 text-center">
                        <input
                          type="number"
                          value={adjustments[row._id]?.value || ""}
                          onChange={(e) =>
                            setAdjustments((prev) => ({
                              ...prev,
                              [row._id]: {
                                ...prev[row._id],
                                value: Number(e.target.value),
                              },
                            }))
                          }
                          placeholder="0"
                          className="w-20 sm:w-16 text-center px-2 py-1 rounded-xl bg-blue-50 border border-blue-200 focus:ring-2 focus:ring-blue-500/30 outline-none transition-all duration-200 font-semibold text-blue-600"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={adjustments[row._id]?.reason || ""}
                          onChange={(e) =>
                            setAdjustments((prev) => ({
                              ...prev,
                              [row._id]: {
                                ...prev[row._id],
                                reason: e.target.value,
                              },
                            }))
                          }
                          placeholder="Reason"
                          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 focus:ring-2 focus:ring-blue-500/30 outline-none transition-all duration-200"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleUpdate(row)}
                          title="Update"
                          className="flex items-center justify-center p-2 rounded-2xl bg-blue-50 text-blue-600 shadow-md hover:bg-blue-100 hover:scale-105 transition-all duration-200"
                        >
                          <Save size={20} className="stroke-1" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* ================= HISTORY PANEL ================= */}
      <div
        className={`fixed inset-0 z-[9998] ${isHistoryOpen ? "visible" : "invisible"}`}
      >
        <div
          onClick={closeHistory}
          className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-500 ${isHistoryOpen ? "opacity-100" : "opacity-0"}`}
        />
        <div
          className={`absolute right-0 top-0 h-full w-full sm:w-full md:w-[70%] lg:w-[70%] xl:w-[70%] bg-white/90 backdrop-blur-3xl border-l border-slate-200/40 shadow-[0_25px_70px_rgba(0,0,0,0.2)] transition-transform duration-500 ease-out flex flex-col ${isHistoryOpen ? "translate-x-0" : "translate-x-full"}`}
        >
          <div className="px-6 sm:px-4 py-5 border-b border-slate-200/40 bg-white/70 backdrop-blur-xl flex items-center justify-between sticky top-0 z-20">
            <div className="flex items-center gap-3 sm:gap-2">
              <div className="p-3 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg">
                <History size={18} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {selectedUser?.name}&apos;s History
                </h2>
                <p className="text-sm text-slate-500">
                  Leave history and balance changes
                </p>
              </div>
            </div>
            <button
              onClick={closeHistory}
              className="p-2 rounded-full hover:bg-slate-200/50 transition-all"
            >
              <X size={22} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 sm:px-4 py-6 space-y-6">
            {/* UPDATED EQUAL WIDTH FILTER BAR */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white/80 backdrop-blur-xl border border-slate-200/40 rounded-3xl p-5 shadow-md hover:shadow-lg transition-all duration-300">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={period.from}
                  onChange={(e) =>
                    setPeriod({ ...period, from: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-white/50 focus:ring-2 focus:ring-blue-500/30 outline-none transition-all"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={period.to}
                  onChange={(e) => setPeriod({ ...period, to: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-white/50 focus:ring-2 focus:ring-blue-500/30 outline-none transition-all"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">
                  Leave Type
                </label>
                <select
                  value={selectedHistoryLeaveType}
                  onChange={(e) => {
                    console.log("Dropdown changed to:", e.target.value);
                    setSelectedHistoryLeaveType(e.target.value);
                  }}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-white/50 focus:ring-2 focus:ring-blue-500/30 outline-none transition-all"
                >
                  {historyLeaveTypes.map((type) => (
                    <option key={type._id} value={type.name}>
                      {type.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="bg-white/80 backdrop-blur-xl border border-slate-200/40 rounded-3xl overflow-x-auto shadow-md">
              <table className="w-full min-w-[600px] text-left">
                <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200/40">
                  <tr className="text-sm text-slate-500">
                    <th className="px-6 py-4 font-medium">Date</th>
                    <th className="px-6 py-4 font-medium">Type</th>
                    <th className="px-6 py-4 font-medium text-center">Added</th>
                    <th className="px-6 py-4 font-medium text-center">Used</th>
                    <th className="px-6 py-4 font-medium text-center">
                      Balance
                    </th>
                    <th className="px-6 py-4 font-medium text-left">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/30">
                  {historyData.map((row, idx) => (
                    <tr
                      key={idx}
                      className="hover:bg-blue-50/40 transition-all duration-200"
                    >
                      <td className="px-6 py-4">{row.date}</td>
                      <td className="px-6 py-4">{row.type}</td>
                      <td className="px-6 py-4 text-center font-semibold text-blue-600">
                        {row.added}
                      </td>
                      <td className="px-6 py-4 text-center font-semibold text-red-600">
                        {row.used}
                      </td>
                      <td className="px-6 py-4 text-center font-semibold text-slate-900">
                        {row.balance}
                      </td>
                      <td className="px-6 py-4 text-left text-slate-700">
                        {row.remarks || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* ================= HEADER ================= */}
      <header className="flex-none w-full bg-white border-b border-slate-100 px-6 py-6 z-50">
        <div className="max-w-[1600px] mx-auto flex justify-center">
          <div className="relative w-full max-w-2xl flex items-center gap-4">
            <div className="relative flex-1">
              <Search
                className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"
                size={18}
              />
              <input
                type="text"
                placeholder="Search employee..."
                className="w-full pl-14 pr-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
            <button className="p-4 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-2xl shadow-md hover:shadow-lg active:scale-95 transition-all">
              <Download size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* ================= MOBILE VIEW ================= */}
      <div className="block lg:hidden p-4 space-y-3">
        {currentRecords.map((row, index) => {
          // Check if any leave type is "Expired" for this row
          const isExpired = leaveTypes.some((type) => row[type] === "Expired");

          return (
            <div
              key={index}
              className={`bg-white rounded-[24px] border border-slate-100 overflow-hidden shadow-sm transition-opacity ${isExpired ? "opacity-90" : ""}`}
            >
              <div
                onClick={() => toggleExpand(index)}
                className="p-4 flex items-center justify-between cursor-pointer active:bg-slate-50 transition-all"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`size-10 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-md ${isExpired ? "bg-slate-400" : "bg-blue-600"}`}
                  >
                    {getInitials(row.name)}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-slate-900">
                      {row.name}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400 uppercase">
                      {row.jd}
                    </span>
                  </div>
                </div>
                <div className="p-2 bg-slate-50 rounded-full text-slate-400">
                  {expandedId === index ? (
                    <ChevronUp size={16} />
                  ) : (
                    <ChevronDown size={16} />
                  )}
                </div>
              </div>

              {expandedId === index && (
                <div className="px-4 pb-4 animate-in fade-in slide-in-from-top-2">
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    {leaveTypes.map((type) => (
                      <div
                        key={type}
                        className={`flex justify-between items-center p-3 rounded-xl border ${
                          row[type] === "Expired"
                            ? "bg-red-50 border-red-100"
                            : "bg-slate-50/50 border-slate-100/50"
                        }`}
                      >
                        <span className="text-[9px] text-slate-500 uppercase font-bold">
                          {type}
                        </span>
                        <span
                          className={`text-xs font-black ${
                            row[type] === 0 ||
                            row[type] === "-" ||
                            row[type] === undefined
                              ? "text-slate-400 opacity-60"
                              : row[type] === "Expired"
                                ? "text-red-600"
                                : "text-blue-600"
                          }`}
                        >
                          {row[type] ?? "-"}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button
                      disabled={isExpired}
                      onClick={() => openDrawer(row)}
                      title="Edit Record"
                      className={`flex-1 py-3 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                        isExpired
                          ? "bg-slate-300 cursor-not-allowed"
                          : "bg-blue-600 active:scale-95 shadow-md"
                      }`}
                    >
                      <Settings2 size={14} /> Edit
                    </button>
                    <button
                      title="View History"
                      onClick={() => openHistory(row)}
                      className="px-4 py-3 bg-blue-50 text-blue-600 rounded-xl transition-all active:scale-95 cursor-pointer hover:bg-blue-100"
                    >
                      <History size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ================= DESKTOP TABLE ================= */}
      <main className="flex-1 w-full p-8 flex flex-col overflow-y-auto hidden lg:flex">
        <div className="hidden lg:flex flex-col bg-white/80 backdrop-blur-xl rounded-[32px] border border-slate-200/50 shadow-[0_10px_40px_rgba(0,0,0,0.06)] overflow-hidden w-full mx-auto">
          <div ref={scrollRef} className="overflow-x-auto scroll-smooth">
            <div className="w-[1400px]">
              <table className="w-full border-separate border-spacing-0">
                <thead className="sticky top-0 z-40 bg-gradient-to-r from-slate-50 to-slate-100">
                  <tr>
                    <th className="px-8 py-5 sticky left-0 bg-slate-50 z-50 border-b border-slate-200">
                      <button
                        onClick={() => handleScroll("left")}
                        className="p-2 bg-white text-blue-600 rounded-xl border border-blue-100 shadow-sm"
                      >
                        <ChevronLeft size={20} strokeWidth={3} />
                      </button>
                    </th>
                    {leaveTypes.map((type) => (
                      <th
                        key={type}
                        className="px-4 py-5 text-[11px] font-bold text-slate-500 uppercase text-center min-w-[120px] border-b border-slate-200 tracking-wider"
                      >
                        {type}
                      </th>
                    ))}
                    <th className="px-8 py-5 sticky right-0 bg-slate-50 z-50 border-b border-slate-200 text-right">
                      <button
                        onClick={() => handleScroll("right")}
                        className="p-2 bg-white text-blue-600 rounded-xl border border-blue-100 shadow-sm"
                      >
                        <ChevronRight size={20} strokeWidth={3} />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {currentRecords.map((row) => {
                    const isExpired = leaveTypes.some(
                      (type) => row[type] === "Expired",
                    );

                    return (
                      <tr
                        key={row._id}
                        onClick={() => !isExpired && openDrawer(row)}
                        className={`group transition-all duration-300 ${
                          isExpired
                            ? "bg-slate-50/50 cursor-not-allowed"
                            : "hover:bg-gradient-to-r hover:from-blue-50/40 hover:to-indigo-50/30 cursor-pointer"
                        }`}
                      >
                        <td className="px-8 py-4 sticky left-0 bg-white group-hover:bg-blue-50/30 z-30 border-r border-slate-100">
                          <div className="flex items-center gap-4">
                            <div className="size-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold">
                              {getInitials(row.name)}
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-sm font-bold text-slate-900 truncate">
                                {row.name}
                              </span>
                              <span className="text-xs text-slate-400 truncate uppercase">
                                {row.jd}
                              </span>
                            </div>
                          </div>
                        </td>
                        {leaveTypes.map((type) => (
                          <td key={type} className="px-4 py-4 text-center">
                            <span
                              className={`inline-flex items-center justify-center min-w-[40px] h-8 px-2 rounded-lg text-xs font-bold ${
                                row[type] === 0 ||
                                row[type] === "-" ||
                                row[type] === undefined
                                  ? "text-slate-300"
                                  : row[type] === "Expired"
                                    ? "bg-red-50 text-red-600 border border-red-100"
                                    : "bg-blue-50 text-blue-700 border border-blue-100"
                              }`}
                            >
                              {row[type] ?? "-"}
                            </span>
                          </td>
                        ))}
                        <td className="px-8 py-4 sticky right-0 bg-white group-hover:bg-blue-50/30 z-30 border-l border-slate-100">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              disabled={isExpired}
                              onClick={(e) => {
                                e.stopPropagation();
                                openDrawer(row);
                              }}
                              className={`px-3 py-2 text-white rounded-xl text-xs font-bold transition-all ${
                                isExpired
                                  ? "bg-slate-300 shadow-none cursor-not-allowed"
                                  : "bg-gradient-to-tr from-blue-600 to-indigo-600 shadow-md hover:shadow-lg active:scale-95"
                              }`}
                            >
                              <Settings2 size={14} />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openHistory(row);
                              }}
                              className="p-2 bg-blue-50 text-blue-600 rounded-xl border border-blue-100 cursor-pointer hover:bg-blue-100 transition-colors"
                            >
                              <History size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Pagination */}
        <div className="flex py-6 items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase">
              Navigation
            </span>
            <div className="text-sm font-bold text-slate-800">
              Page {currentPage} / {totalPages}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-3 rounded-xl border border-blue-200 text-blue-700 hover:bg-blue-600 hover:text-white transition-all"
            >
              <ChevronLeft size={20} strokeWidth={3} />
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-3 rounded-xl border border-blue-200 text-blue-700 hover:bg-blue-600 hover:text-white transition-all"
            >
              <ChevronRight size={20} strokeWidth={3} />
            </button>
          </div>
        </div>
      </main>

      {/* Modern Scrollbar */}
      <style jsx global>{`
        ::-webkit-scrollbar {
          height: 8px;
          width: 8px;
        }
        ::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 20px;
        }
        ::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 20px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
    </div>
  );
}
