"use client";
import { getServerTime } from "@/app/components/attendance/serverTime";
import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  CheckCircle2,
  XCircle,
  Users,
  AlertTriangle,
  Clock,
  Search,
  Check,
  X,
  Pencil,
  ChevronDown,
  RefreshCw,
  Save,
  ArrowRight,
  Timer,
  Plane,
  Zap,
  LogOut,
  Fingerprint,
  Trash2,
  Download,
  UserPlus, // New Icon
} from "lucide-react";

export default function AdminTimeSheet() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [attendanceData, setAttendanceData] = useState([]);
  const [regularizationRequests, setRegularizationRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [manualUsers, setManualUsers] = useState([]);
  const [modalDate, setModalDate] = useState("");
  const [selectedRows, setSelectedRows] = useState([]);

  // ✅ New States for Missing Users Modal
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [isFetchingUsers, setIsFetchingUsers] = useState(false);
  const [defaultCheckIn, setDefaultCheckIn] = useState(""); // e.g., "09:00"
  const [defaultCheckOut, setDefaultCheckOut] = useState(""); // e.g., "18:00"
  const [defaultStatus, setDefaultStatus] = useState("present");

  const [stats, setStats] = useState({
    present: 0,
    absent: 0,
    halfDay: 0,
    late: 0,
    employees: 0,
    onTime: 0,
    onLeave: 0,
    overtime: 0,
    earlyExit: 0,
    missedOut: 0,
  });

  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const fetchManualEntryUsers = async (date) => {
    setIsFetchingUsers(true);
    try {
      const response = await fetch("/api/attendance/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date }), // use the date from parameter
      });

      const data = await response.json();

      if (response.ok) {
        setManualUsers(data);
      }
    } catch (err) {
      console.error("Manual entry fetch error:", err);
    } finally {
      setIsFetchingUsers(false);
    }
  };

  // --- UI Style Map for Statuses ---
  const statusStyles = {
    present: "text-emerald-600 border-emerald-100 bg-emerald-50/30",
    absent: "text-rose-600 border-rose-100 bg-rose-50/30",
    late: "text-orange-600 border-orange-100 bg-orange-50/30",
    halfday: "text-amber-600 border-amber-100 bg-amber-50/30",
    ontime: "text-cyan-600 border-cyan-100 bg-cyan-50/30",
    onleave: "text-blue-600 border-blue-100 bg-blue-50/30",
    overtime: "text-indigo-600 border-indigo-100 bg-indigo-50/30",
    earlyleaver: "text-pink-600 border-pink-100 bg-pink-50/30",
    missedout: "text-slate-500 border-slate-200 bg-slate-50/30",
  };

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(
      () => setToast({ show: false, message: "", type: "success" }),
      3000
    );
  };

  const formatTimeString = (timeStr) => {
    if (!timeStr || typeof timeStr !== "string" || !timeStr.includes(":"))
      return "--:--";
    const [hours, minutes] = timeStr.split(":");
    let h = parseInt(hours, 10);
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h.toString().padStart(2, "0")}:${minutes} ${ampm}`;
  };

  // ✅ FIXED HELPER: Ensures 69.63 mins displays as 1.2 hours
  const formatSmartTime = (totalMinutes) => {
    if (!totalMinutes || totalMinutes <= 0) return "0 hours";
    if (totalMinutes < 60) {
      return `${Math.round(totalMinutes)} mins`;
    } else {
      // 69.63 / 60 = 1.1605... -> .toFixed(1) = 1.2
      const hrs = Number((totalMinutes / 60).toFixed(1));
      return `${hrs} ${hrs === 1 ? "hour" : "hours"}`;
    }
  };

  const fetchAdminData = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/attendance/admin-all`);
      const data = await response.json();
      if (response.ok) {
        const formattedHistory = data.history.map((item) => {
          const fullName = `${item.user?.firstName || ""} ${
            item.user?.lastName || ""
          }`.trim();
          return {
            id: item._id,
            userId: item.userId,
            name: fullName || "Employee",
            dept: item.user?.jd || "Staff",
            date: new Date(item.date).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            }),
            in: item.checkIn
              ? new Date(item.checkIn).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })
              : "-",
            out: item.checkOut
              ? new Date(item.checkOut).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })
              : "-",
            // ✅ FIX: Use raw totalHours (minutes) for calculation
            hrs: formatSmartTime(item.totalHours),
            rawMinutes: item.totalHours || 0,
            status: item.status || "Present",
            type: (item.status || "present").toLowerCase().replace(/\s/g, ""),
            initial: (fullName || "E")
              .split(" ")
              .map((n) => n[0])
              .join("")
              .toUpperCase(),
          };
        });

        setAttendanceData(formattedHistory);
        setRegularizationRequests(data.regularization || []);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const initServerTime = async () => {
      const timeData = await getServerTime();
      const today = timeData.fullPkt.split("T")[0];
      setFromDate(today);
      setToDate(today);
    };
    initServerTime();
  }, []);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  const parseTime = (str) => {
    if (!str) return null;

    // Try ISO/24-hour format
    const date = new Date(str);
    if (!isNaN(date)) return date.getHours() * 60 + date.getMinutes();

    // Fallback to AM/PM parsing
    const match = str.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return null;
    let [_, hrs, mins, period] = match;
    hrs = parseInt(hrs);
    mins = parseInt(mins);
    if (period.toUpperCase() === "PM" && hrs !== 12) hrs += 12;
    if (period.toUpperCase() === "AM" && hrs === 12) hrs = 0;
    return hrs * 60 + mins;
  };

  // Main calculation
  const calculateNewHours = (inStr, outStr) => {
    const inMins = parseTime(inStr);
    const outMins = parseTime(outStr);

    if (inMins !== null && outMins !== null) {
      if (outMins < inMins) return "Invalid Time";
      const diffMins = outMins - inMins;
      return formatSmartTime(diffMins);
    }
    return "0 mins";
  };

  const handleInputChange = (id, field, value) => {
    setAttendanceData((prev) =>
      prev.map((row) => {
        if (row.id === id) {
          let updatedRow = { ...row, [field]: value };

          // Handle Status Mapping
          if (field === "type") {
            const statusMap = {
              present: "Present",
              absent: "Absent",
              late: "Late",
              halfday: "Half Day",
              ontime: "On Time",
              onleave: "On Leave",
              overtime: "Overtime",
              earlyleaver: "Early Leaver",
              missedout: "Missed Out",
            };
            updatedRow.status = statusMap[value] || "Present";
          }

          // ✅ FIX: Recalculate duration when In/Out changes
          if (field === "in" || field === "out") {
            const inMins = parseTime(updatedRow.in);
            const outMins = parseTime(updatedRow.out);

            if (inMins !== null && outMins !== null && outMins >= inMins) {
              const diffMins = outMins - inMins;
              updatedRow.rawMinutes = diffMins;
              updatedRow.hrs = formatSmartTime(diffMins);
            } else if (
              inMins !== null &&
              outMins !== null &&
              outMins < inMins
            ) {
              updatedRow.hrs = "Invalid Time";
              updatedRow.rawMinutes = 0;
            }
          }

          return updatedRow;
        }
        return row;
      })
    );
  };

  const saveRow = async (id) => {
    const row = attendanceData.find((r) => r.id === id);
    const extractMinutes = (hrsStr) => {
      if (!hrsStr || hrsStr === "Invalid Time") return 0;
      if (hrsStr.includes("hrs")) return parseFloat(hrsStr) * 60;
      if (hrsStr.includes("mins")) return parseFloat(hrsStr);
      return 0;
    };

    try {
      const response = await fetch("/api/attendance/admin-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: row.id,
          inStr: row.in,
          outStr: row.out,
          status: row.status,
          totalHours: extractMinutes(row.hrs),
        }),
      });

      if (response.ok) {
        setEditingId(null);
        showToast("Record updated in database");
        fetchAdminData();
      } else {
        showToast("Failed to save to database", "error");
      }
    } catch (error) {
      showToast("Network error", "error");
    }
  };

  const deleteRow = async (id) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    try {
      const response = await fetch(`/api/attendance/admin-delete`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (response.ok) {
        showToast("Record deleted successfully", "success");
        fetchAdminData();
      } else {
        showToast("Failed to delete record", "error");
      }
    } catch (error) {
      showToast("Network error during deletion", "error");
    }
  };

  const handleAction = async (id, status) => {
    try {
      const response = await fetch("/api/attendance/admin-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: id, status: status }),
      });
      const result = await response.json();
      if (response.ok) {
        fetchAdminData();
        showToast(
          `Request ${status} successfully`,
          status === "Rejected" ? "error" : "success"
        );
      } else {
        showToast(result.error || "Update failed", "error");
      }
    } catch (error) {
      showToast("An error occurred", "error");
    }
  };

  const filteredData = useMemo(() => {
    return attendanceData.filter((item) => {
      const matchesSearch = item.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchesStatus =
        statusFilter === "all" || item.type === statusFilter;
      const recordDate = new Date(item.date).getTime();
      const start = fromDate ? new Date(fromDate).setHours(0, 0, 0, 0) : null;
      const end = toDate ? new Date(toDate).setHours(23, 59, 59, 999) : null;
      const matchesDate =
        (!start || recordDate >= start) && (!end || recordDate <= end);
      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [searchTerm, statusFilter, attendanceData, fromDate, toDate]);

  useEffect(() => {
    const newStats = {
      present: filteredData.filter((h) => h.type === "present").length,
      absent: filteredData.filter((h) => h.type === "absent").length,
      halfDay: filteredData.filter((h) => h.type === "halfday").length,
      late: filteredData.filter((h) => h.type === "late").length,
      employees: new Set(filteredData.map((h) => h.userId)).size,
      onTime: filteredData.filter((h) => h.type === "ontime").length,
      onLeave: filteredData.filter((h) => h.type === "onleave").length,
      overtime: filteredData.filter((h) => h.type === "overtime").length,
      earlyExit: filteredData.filter((h) => h.type === "earlyleaver").length,
      missedOut: filteredData.filter((h) => h.type === "missedout").length,
    };
    setStats(newStats);
  }, [filteredData]);

  const pendingRegs = regularizationRequests.filter(
    (r) => r.status === "Pending"
  );

  const downloadCSV = () => {
    if (filteredData.length === 0) {
      showToast("No data to export", "error");
      return;
    }
    const headers = [
      "Name",
      "Department",
      "Date",
      "In Time",
      "Out Time",
      "Hours",
      "Status",
    ];
    const rows = filteredData.map((row) => [
      `"${row.name}"`,
      `"${row.dept}"`,
      row.date,
      row.in,
      row.out,
      row.hrs,
      row.status,
    ]);
    const csvContent = [
      headers.join(","),
      ...rows.map((r) => r.join(",")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Attendance_Report_${fromDate}_to_${toDate}.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("CSV Downloaded Successfully");
  };

  const handleSaveSelected = async () => {
    if (selectedRows.length === 0) {
      setToast({ show: true, message: "No users selected", type: "error" });
      return;
    }

    try {
      const payload = selectedRows.map((id) => {
        const user = manualUsers.find((u) => u._id === id);

        // Use the formattedDate (e.g., "2026-01-09") for correct PKT alignment
        const dateStr = user.formattedDate;

        // ✅ Check if the status requires null times
        const isOffDuty =
          user.status?.toUpperCase() === "ABSENT" ||
          user.status?.toUpperCase() === "ONLEAVE";

        const parseTimeToISO = (timeStr) => {
          // ✅ Force null if user is Absent or Onleave
          if (isOffDuty || !timeStr || timeStr === "-") return null;

          const isoWithOffset = `${dateStr}T${timeStr}:00+05:00`;
          const d = new Date(isoWithOffset);
          return !isNaN(d.getTime()) ? d.toISOString() : null;
        };

        const checkInISO = parseTimeToISO(user.check_in);
        const checkOutISO = parseTimeToISO(user.check_out);

        // Calculate total hours
        let totalHours = 0;
        if (!isOffDuty && checkInISO && checkOutISO) {
          totalHours =
            (new Date(checkOutISO) - new Date(checkInISO)) / (1000 * 60 * 60);
          totalHours = Math.round(totalHours * 100) / 100;
        }

        return {
          userId: user._id,
          date: user.date, // Anchored UTC date (e.g., Jan 8 19:00 for Jan 9 PKT)
          checkIn: checkInISO, // null if Absent/Onleave
          checkOut: checkOutISO, // null if Absent/Onleave
          status: user.status,
          totalHours: isOffDuty ? 0 : totalHours, // Force 0 if Absent/Onleave
        };
      });

      const res = await fetch("/api/attendance/admin-update-bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: payload }),
      });

      if (res.ok) {
        setToast({
          show: true,
          message: "Records updated successfully",
          type: "success",
        });
        setIsModalOpen(false);
        fetchAdminData(); // Refresh main dashboard
      } else {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to save");
      }
    } catch (err) {
      console.error("Save Error:", err);
      setToast({
        show: true,
        message: err.message || "Error saving records",
        type: "error",
      });
    }
  };

  {
    isModalOpen && (
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-black/30 backdrop-blur-sm"
          onClick={() => setIsModalOpen(false)}
        />

        {/* Modal */}
        <div className="relative bg-white w-full max-w-6xl rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-slate-100">
            <div>
              <h3 className="text-2xl font-extrabold text-slate-900">
                Manual Attendance Entry
              </h3>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mt-1">
                Add or edit missing check-in records
              </p>
            </div>
            <button
              onClick={() => setIsModalOpen(false)}
              className="p-3 rounded-xl bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-500 transition-all"
            >
              ✕
            </button>
          </div>

          {/* Date Selector */}
          <div className="p-6 border-b border-slate-100 flex items-center gap-4">
            <label className="text-sm font-bold text-slate-600 uppercase tracking-wide">
              Select Date:
            </label>
            <input
              type="date"
              value={modalDate}
              onChange={async (e) => {
                setModalDate(e.target.value);
                await fetchManualEntryUsers(e.target.value);
                setSelectedRows([]);
              }}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold transition-all focus:ring-2 focus:ring-indigo-100 focus:outline-none"
            />
          </div>

          {/* Table */}
          <div className="p-6 max-h-[65vh] overflow-y-auto">
            <div className="grid grid-cols-[0.5fr_2fr_1.2fr_1.2fr_1.2fr_1.5fr] gap-4 items-center text-xs font-bold uppercase tracking-wider text-slate-400 sticky top-0 bg-white z-10 border-b border-slate-100 px-4 py-2">
              <input
                type="checkbox"
                className="w-4 h-4 accent-indigo-600 rounded"
                checked={
                  manualUsers.length > 0 &&
                  selectedRows.length === manualUsers.length
                }
                onChange={(e) => {
                  const updatedSelected = e.target.checked
                    ? manualUsers.map((u) => u._id)
                    : [];
                  setSelectedRows(updatedSelected);

                  // Auto-fill check-in, check-out, status
                  const defaultCheckIn = "10:00 AM";
                  const defaultCheckOut = "08:30 PM";

                  const updatedUsers = manualUsers.map((u) =>
                    updatedSelected.includes(u._id)
                      ? {
                          ...u,
                          check_in: defaultCheckIn,
                          check_out: defaultCheckOut,
                          status: "PRESENT",
                        }
                      : { ...u, check_in: "", check_out: "", status: "" }
                  );
                  setManualUsers(updatedUsers);
                }}
              />
              <div>User</div>
              <div>Date</div>
              <div>Check In</div>
              <div>Check Out</div>
              <div>Status</div>
            </div>

            {manualUsers.length === 0 ? (
              <p className="text-center text-sm text-slate-400 py-10">
                No missing entries for this date.
              </p>
            ) : (
              manualUsers.map((u, index) => {
                const isSelected = selectedRows.includes(u._id);

                return (
                  <div
                    key={u._id}
                    className={`grid grid-cols-[0.5fr_2fr_1.2fr_1.2fr_1.2fr_1.5fr] gap-4 items-center p-4 rounded-2xl border cursor-pointer ${
                      isSelected
                        ? "bg-indigo-50 border-indigo-200 shadow-md"
                        : index % 2 === 0
                        ? "bg-white border-slate-200 hover:shadow-md"
                        : "bg-slate-50 border-slate-200 hover:shadow-md"
                    }`}
                    onClick={() => {
                      const updatedSelected = [...selectedRows];
                      const updatedUsers = [...manualUsers];

                      if (isSelected) {
                        const idx = updatedSelected.indexOf(u._id);
                        if (idx > -1) updatedSelected.splice(idx, 1);
                        updatedUsers[index].check_in = "";
                        updatedUsers[index].check_out = "";
                        updatedUsers[index].status = "";
                      } else {
                        updatedSelected.push(u._id);
                        updatedUsers[index].check_in = "10:00 AM";
                        updatedUsers[index].check_out = "08:30 PM";
                        updatedUsers[index].status = "PRESENT";
                      }

                      setSelectedRows(updatedSelected);
                      setManualUsers(updatedUsers);
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        e.stopPropagation();
                        const updatedSelected = [...selectedRows];
                        const updatedUsers = [...manualUsers];

                        if (e.target.checked) {
                          updatedSelected.push(u._id);
                          updatedUsers[index].check_in = "10:00 AM";
                          updatedUsers[index].check_out = "08:30 PM";
                          updatedUsers[index].status = "PRESENT";
                        } else {
                          const idx = updatedSelected.indexOf(u._id);
                          if (idx > -1) updatedSelected.splice(idx, 1);
                          updatedUsers[index].check_in = "";
                          updatedUsers[index].check_out = "";
                          updatedUsers[index].status = "";
                        }

                        setSelectedRows(updatedSelected);
                        setManualUsers(updatedUsers);
                      }}
                      className="w-4 h-4 accent-indigo-600 rounded"
                    />

                    {/* USER */}
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {u.name}
                      </p>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase">
                        {u.jd}
                      </p>
                    </div>

                    {/* DATE */}
                    <input
                      type="date"
                      value={u.date}
                      readOnly
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 text-sm font-semibold cursor-not-allowed"
                    />

                    {/* CHECK IN */}
                    <input
                      type="time"
                      value={u.check_in === "-" ? "" : u.check_in}
                      onChange={(e) => {
                        const updated = [...manualUsers];
                        updated[index].check_in = e.target.value;
                        setManualUsers(updated);
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold transition-all focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                    />

                    {/* CHECK OUT */}
                    <input
                      type="time"
                      value={u.check_out === "-" ? "" : u.check_out}
                      onChange={(e) => {
                        const updated = [...manualUsers];
                        updated[index].check_out = e.target.value;
                        setManualUsers(updated);
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold transition-all focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                    />

                    {/* STATUS */}
                    <select
                      value={u.status.toLowerCase()}
                      onChange={(e) => {
                        const updated = [...manualUsers];
                        updated[index].status = e.target.value.toUpperCase();
                        setManualUsers(updated);
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold uppercase tracking-wider transition-all focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                    >
                      {[
                        "present",
                        "absent",
                        "late",
                        "halfday",
                        "ontime",
                        "onleave",
                        "overtime",
                        "earlyleaver",
                        "missedout",
                      ].map((opt) => (
                        <option key={opt} value={opt}>
                          {opt.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-3 p-6 border-t border-slate-100 bg-slate-50">
            <button
              onClick={() => setIsModalOpen(false)}
              className="px-6 py-3 rounded-xl bg-white border border-slate-200 text-slate-600 font-bold uppercase text-xs shadow-sm hover:bg-slate-100 transition-all"
            >
              Close
            </button>

            <button
              onClick={() => handleSaveSelected()}
              className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold uppercase text-xs shadow-lg hover:bg-indigo-700 transition-all"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative space-y-10 antialiased max-w-[1600px] mx-auto p-4 md:p-8">
      {/* 0. TOAST COMPONENT */}
      {toast.show && (
        <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-top-8 duration-300">
          <div
            className={`flex items-center gap-3 px-6 py-4 rounded-[24px] shadow-2xl border ${
              toast.type === "success"
                ? "bg-white border-emerald-100 text-emerald-600"
                : "bg-white border-rose-100 text-rose-600"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 size={20} />
            ) : (
              <AlertTriangle size={20} />
            )}
            <span className="text-[13px] font-bold tracking-tight">
              {toast.message}
            </span>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            onClick={() => setIsModalOpen(false)}
          />

          {/* Modal */}
          <div className="relative bg-white w-full max-w-6xl rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <h3 className="text-2xl font-extrabold text-slate-900">
                Manual Attendance Entry
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-3 rounded-xl bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-500"
              >
                ✕
              </button>
            </div>

            {/* Date Selector */}
            <div className="p-6 border-b border-slate-100 flex items-center gap-4">
              <label className="text-sm font-bold text-slate-600 uppercase">
                Select Date:
              </label>
              <input
                type="date"
                value={modalDate}
                onChange={async (e) => {
                  setModalDate(e.target.value);
                  await fetchManualEntryUsers(e.target.value);
                  setSelectedRows([]);
                }}
                className="px-4 py-2 rounded-xl border bg-slate-50"
              />
            </div>

            {/* Table */}
            <div className="p-6 max-h-[65vh] overflow-y-auto">
              {/* Header Row */}
              <div className="grid grid-cols-[0.5fr_2fr_1.2fr_1.2fr_1.2fr_1.5fr] gap-4 text-xs font-bold uppercase text-slate-400 border-b px-4 py-2 sticky top-0 bg-white z-10">
                <input
                  type="checkbox"
                  checked={
                    manualUsers.length > 0 &&
                    selectedRows.length === manualUsers.length
                  }
                  onChange={(e) => {
                    const isAllChecked = e.target.checked;

                    // 1. Update IDs
                    setSelectedRows(
                      isAllChecked ? manualUsers.map((u) => u._id) : []
                    );

                    // 2. Update all row values immediately
                    setManualUsers((prev) =>
                      prev.map((u) => ({
                        ...u,
                        check_in: isAllChecked ? "10:00" : "-",
                        check_out: isAllChecked ? "19:00" : "-",
                        status: isAllChecked ? "PRESENT" : "ONLEAVE",
                      }))
                    );
                  }}
                  className="w-4 h-4 accent-indigo-600"
                />
                <div>User</div>
                <div>Date</div>
                <div>Check In</div>
                <div>Check Out</div>
                <div>Status</div>
              </div>

              {/* Rows */}
              {manualUsers.length === 0 ? (
                <p className="text-center text-slate-400 py-10">
                  No missing entries
                </p>
              ) : (
                manualUsers.map((u, index) => {
                  const isSelected = selectedRows.includes(u._id);

                  // FIXED TOGGLE FUNCTION
                  const handleRowCheckbox = (checked) => {
                    // Update IDs list
                    setSelectedRows((prev) =>
                      checked
                        ? [...prev, u._id]
                        : prev.filter((id) => id !== u._id)
                    );

                    // Update this specific row's values
                    setManualUsers((prev) =>
                      prev.map((row, i) =>
                        i === index
                          ? {
                              ...row,
                              check_in: checked ? "10:00" : "-",
                              check_out: checked ? "19:00" : "-",
                              status: checked ? "PRESENT" : "ONLEAVE",
                            }
                          : row
                      )
                    );
                  };

                  return (
                    <div
                      key={u._id}
                      className={`grid grid-cols-[0.5fr_2fr_1.2fr_1.2fr_1.2fr_1.5fr] gap-4 items-center p-3 rounded-xl border mt-2 ${
                        isSelected
                          ? "bg-indigo-50 border-indigo-200"
                          : "border-slate-200"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => handleRowCheckbox(e.target.checked)}
                        className="w-4 h-4 accent-indigo-600"
                      />

                      <div>
                        <p className="font-bold text-slate-900">
                          {u.name || `${u.firstName} ${u.lastName}`}
                        </p>
                        <p className="text-[10px] text-slate-400 uppercase">
                          {u.dept || u.jd}
                        </p>
                      </div>

                      <input
                        type="text"
                        value={u.date}
                        disabled
                        className="px-3 py-2 rounded-xl border bg-slate-100 text-slate-500 text-sm"
                      />

                      {/* CHECK IN INPUT */}
                      <input
                        type="time"
                        // Ensures value is NEVER undefined or "-"
                        value={
                          u.check_in === "-" || !u.check_in ? "" : u.check_in
                        }
                        onChange={(e) => {
                          setManualUsers((prev) =>
                            prev.map((row, i) =>
                              i === index
                                ? { ...row, check_in: e.target.value }
                                : row
                            )
                          );
                        }}
                        className="px-3 py-2 rounded-xl border bg-slate-50"
                      />

                      {/* CHECK OUT INPUT */}
                      <input
                        type="time"
                        value={
                          u.check_out === "-" || !u.check_out ? "" : u.check_out
                        }
                        onChange={(e) => {
                          setManualUsers((prev) =>
                            prev.map((row, i) =>
                              i === index
                                ? { ...row, check_out: e.target.value }
                                : row
                            )
                          );
                        }}
                        className="px-3 py-2 rounded-xl border bg-slate-50"
                      />

                      <select
                        value={u.status.toLowerCase()}
                        onChange={(e) => {
                          setManualUsers((prev) =>
                            prev.map((row, i) =>
                              i === index
                                ? {
                                    ...row,
                                    status: e.target.value.toUpperCase(),
                                  }
                                : row
                            )
                          );
                        }}
                        className="px-3 py-2 rounded-xl border bg-white font-bold uppercase text-xs"
                      >
                        {[
                          "present",
                          "absent",
                          "late",
                          "halfday",
                          "ontime",
                          "onleave",
                          "overtime",
                          "earlyleaver",
                          "missedout",
                        ].map((opt) => (
                          <option key={opt} value={opt}>
                            {opt.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 p-6 border-t bg-slate-50">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-6 py-3 rounded-xl border bg-white font-bold text-slate-600"
              >
                Close
              </button>
              <button
                onClick={handleSaveSelected}
                className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all"
              >
                Save {selectedRows.length > 0 ? `(${selectedRows.length})` : ""}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. STATS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {[
          {
            label: "Present",
            val: stats.present,
            icon: CheckCircle2,
            color: "text-emerald-600",
            bg: "bg-emerald-50/60",
            border: "border-emerald-100",
          },
          {
            label: "Absent",
            val: stats.absent,
            icon: XCircle,
            color: "text-rose-600",
            bg: "bg-rose-50/60",
            border: "border-rose-100",
          },
          {
            label: "Half Days",
            val: stats.halfDay,
            icon: Clock,
            color: "text-amber-600",
            bg: "bg-amber-50/60",
            border: "border-amber-100",
          },
          {
            label: "Late",
            val: stats.late,
            icon: AlertTriangle,
            color: "text-orange-600",
            bg: "bg-orange-50/60",
            border: "border-orange-100",
          },
          {
            label: "Employees",
            val: stats.employees,
            icon: Users,
            color: "text-purple-600",
            bg: "bg-purple-50/60",
            border: "border-purple-100",
          },
          {
            label: "On Time",
            val: stats.onTime,
            icon: Timer,
            color: "text-cyan-600",
            bg: "bg-cyan-50/60",
            border: "border-cyan-100",
          },
          {
            label: "On Leave",
            val: stats.onLeave,
            icon: Plane,
            color: "text-blue-600",
            bg: "bg-blue-50/60",
            border: "border-blue-100",
          },
          {
            label: "Overtime",
            val: stats.overtime,
            icon: Zap,
            color: "text-yellow-600",
            bg: "bg-yellow-50/60",
            border: "border-yellow-100",
          },
          {
            label: "Early Leavers",
            val: stats.earlyExit,
            icon: LogOut,
            color: "text-pink-600",
            bg: "bg-pink-50/60",
            border: "border-pink-100",
          },
          {
            label: "Missed Out",
            val: stats.missedOut,
            icon: Fingerprint,
            color: "text-slate-500",
            bg: "bg-slate-50/60",
            border: "border-slate-200",
          },
        ].map((s, i) => (
          <div
            key={i}
            className={`flex items-center gap-4 p-4 rounded-[22px] border shadow-sm transition-all duration-300 hover:shadow-md hover:bg-white group ${s.bg} ${s.border}`}
          >
            <div
              className={`flex-shrink-0 w-10 h-10 rounded-xl bg-white flex items-center justify-center ${s.color} shadow-sm group-hover:scale-110 transition-transform`}
            >
              <s.icon size={18} strokeWidth={2.5} />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xl font-black text-slate-800 leading-tight tracking-tight">
                {s.val || 0}
              </span>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest truncate">
                {s.label}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* 2. REGULARIZATION SECTION */}
      {pendingRegs.length > 0 && (
        <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm transition-all">
          <div className="flex items-center justify-between mb-8 px-1">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
              <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">
                Pending Regularization
              </h3>
            </div>
            <span className="px-4 py-1.5 bg-orange-50 text-orange-600 text-[10px] font-bold uppercase tracking-widest rounded-xl border border-orange-100">
              {pendingRegs.length} Request{pendingRegs.length > 1 ? "s" : ""}
            </span>
          </div>
          <div className="space-y-4">
            {pendingRegs.map((reg) => {
              const regName =
                `${reg.user?.firstName || ""} ${
                  reg.user?.lastName || ""
                }`.trim() || "Employee";
              const regInitial = regName
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase();
              return (
                <div
                  key={reg._id}
                  className="p-6 bg-slate-50/50 hover:bg-indigo-50/40 rounded-[32px] border border-transparent hover:border-indigo-100 flex flex-col md:flex-row md:items-center justify-between gap-6 transition-all group"
                >
                  <div className="flex items-center gap-5">
                    <div className="w-14 h-14 bg-indigo-500 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-lg uppercase transition-transform group-hover:scale-105">
                      {regInitial}
                    </div>
                    <div>
                      <h6 className="text-[16px] font-bold text-slate-800 tracking-tight">
                        {regName}
                      </h6>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">
                          {new Date(reg.regularizationdate).toLocaleDateString(
                            "en-GB",
                            { day: "2-digit", month: "short" }
                          )}
                        </span>
                        <span className="w-1 h-1 rounded-full bg-slate-300" />
                        <span className="text-[10px] font-black text-indigo-600 uppercase tracking-tighter bg-indigo-100/50 px-2 py-0.5 rounded-md">
                          {reg.correctioncategory} Correction
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-3 text-slate-700 bg-white/60 w-fit px-3 py-1.5 rounded-xl border border-indigo-100/50">
                        <Clock size={12} className="text-indigo-400" />
                        <span className="text-[12px] font-black tabular-nums">
                          {formatTimeString(reg.actualin)}
                        </span>
                        <ArrowRight size={12} className="text-slate-300" />
                        <span className="text-[12px] font-black tabular-nums">
                          {formatTimeString(reg.actualout)}
                        </span>
                      </div>
                      <p className="text-[12px] text-slate-500 italic mt-3">
                        &quot;{reg.description}&quot;
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <button
                      onClick={() => handleAction(reg._id, "Approved")}
                      className="flex items-center gap-2 px-6 py-3 bg-white text-emerald-600 text-[11px] font-bold uppercase tracking-widest rounded-2xl border border-emerald-100 hover:bg-emerald-600 hover:text-white active:scale-95 transition-all shadow-sm"
                    >
                      <Check size={16} strokeWidth={3} /> Approve
                    </button>
                    <button
                      onClick={() => handleAction(reg._id, "Rejected")}
                      className="flex items-center gap-2 px-6 py-3 bg-white text-rose-500 text-[11px] font-bold uppercase tracking-widest rounded-2xl border border-rose-100 hover:bg-rose-500 hover:text-white active:scale-95 transition-all shadow-sm"
                    >
                      <X size={16} strokeWidth={3} /> Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. LOG SECTION */}
      <div className="bg-white p-4 md:p-10 rounded-[32px] md:rounded-[48px] border border-slate-100 shadow-sm">
        <div className="flex flex-col xl:flex-row items-center gap-4 md:gap-6 mb-8 md:mb-12">
          <div className="relative group flex-1 w-full">
            <Search
              size={20}
              className="absolute left-6 md:left-7 top-1/2 -translate-y-1/2 text-slate-300 transition-colors group-focus-within:text-indigo-500"
            />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search employee..."
              className="w-full pl-14 md:pl-16 pr-8 h-14 md:h-16 rounded-[20px] md:rounded-[24px] bg-slate-50 text-[14px] md:text-[15px] font-bold outline-none border-2 border-transparent transition-all focus:bg-white focus:border-indigo-100 focus:ring-4 focus:ring-indigo-50/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 md:gap-3 w-full xl:w-auto justify-start md:justify-end">
            <button
              onClick={downloadCSV}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 md:px-8 h-14 md:h-16 rounded-[20px] md:rounded-[24px] bg-emerald-50 text-emerald-600 text-[10px] md:text-[11px] font-black uppercase tracking-widest border border-emerald-100 transition-all hover:bg-emerald-600 hover:text-white active:scale-95 shadow-sm"
            >
              <Download size={18} strokeWidth={2.5} />{" "}
              <span className="hidden sm:block">Export</span>
            </button>

            <div className="flex items-center bg-slate-50 px-4 md:px-6 h-14 md:h-16 rounded-[20px] md:rounded-[24px] border border-slate-100 transition-all focus-within:bg-white focus-within:border-indigo-200 shadow-sm flex-grow md:flex-grow-0">
              <div className="flex flex-col">
                <span className="text-[8px] md:text-[9px] font-black uppercase text-slate-400">
                  From
                </span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="bg-transparent text-[11px] md:text-[12px] font-bold outline-none text-slate-600 w-24"
                />
              </div>
              <div className="h-6 md:h-8 w-[1px] bg-slate-200 mx-2 md:mx-4" />
              <div className="flex flex-col">
                <span className="text-[8px] md:text-[9px] font-black uppercase text-slate-400">
                  To
                </span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="bg-transparent text-[11px] md:text-[12px] font-bold outline-none text-slate-600 w-24"
                />
              </div>
            </div>

            <div className="relative flex-grow sm:flex-grow-0">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full appearance-none pl-6 md:pl-8 pr-12 md:pr-14 h-14 md:h-16 rounded-[20px] md:rounded-[24px] bg-indigo-50 text-indigo-600 text-[10px] md:text-[11px] font-black uppercase tracking-widest outline-none border border-indigo-100 cursor-pointer"
              >
                <option value="all">All Status</option>
                {[
                  "present",
                  "absent",
                  "late",
                  "halfday",
                  "ontime",
                  "onleave",
                  "overtime",
                  "earlyleaver",
                  "missedout",
                ].map((opt) => (
                  <option key={opt} value={opt}>
                    {opt.toUpperCase()}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="absolute right-5 md:right-6 top-1/2 -translate-y-1/2 text-indigo-400 pointer-events-none"
              />
            </div>

            {/* ✅ ADD Manual USERS BUTTON (BEFORE REFRESH) */}
            <button
              onClick={() => {
                setIsModalOpen(true);
                const today = new Date().toISOString().split("T")[0];
                setModalDate(today);
                fetchManualEntryUsers(today);
              }}
              className="w-14 md:w-16 h-14 md:h-16 rounded-[20px] md:rounded-[24px] bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:border-indigo-100 active:scale-95 transition-all shadow-sm"
              title="Manual Action"
            >
              <UserPlus size={20} />
            </button>

            <button
              onClick={async () => {
                const timeData = await getServerTime();
                const today = timeData.fullPkt.split("T")[0];
                setFromDate(today);
                setToDate(today);
                setSearchTerm("");
                setStatusFilter("all");
                fetchAdminData();
              }}
              className="w-14 md:w-16 h-14 md:h-16 rounded-[20px] md:rounded-[24px] bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-indigo-600 active:scale-95 transition-all shadow-sm"
            >
              <RefreshCw
                size={20}
                className={isLoading ? "animate-spin" : ""}
              />
            </button>
          </div>
        </div>

       <div className="space-y-4">
  {/* Table Header */}
  <div className="hidden lg:grid grid-cols-12 px-10 mb-6 text-[11px] font-black text-slate-400 uppercase tracking-[0.15em]">
    <div className="col-span-3">Employee Details</div>
    <div className="col-span-2">Date</div>
    <div className="col-span-2 text-center">Check In</div>
    <div className="col-span-2 text-center">Check Out</div>
    <div className="col-span-1 text-center">Total</div>
    <div className="col-span-2 text-right">Status / Actions</div>
  </div>

  {isLoading ? (
    <div className="py-20 text-center">
      <RefreshCw className="animate-spin inline-block text-indigo-500 mb-2" />
      <p className="text-slate-400 font-bold uppercase text-[12px]">Loading...</p>
    </div>
  ) : filteredData.length === 0 ? (
    <div className="py-20 text-center border-2 border-dashed border-slate-100 rounded-3xl text-slate-400 uppercase font-black text-[12px]">
      No Records Found
    </div>
  ) : (
    filteredData.map((row) => {
      // ✅ 1. Name & Initial Logic
      const nameParts = row.name ? row.name.trim().split(/\s+/) : ["Employee"];
      const firstName = nameParts[0];
      const lastPart = nameParts.length > 1 ? nameParts[nameParts.length - 1] : "";
      const formattedName = lastPart ? `${firstName} ${lastPart[0]}.` : firstName;
      const iconInitial = lastPart 
        ? (firstName[0] + lastPart[0]).toUpperCase() 
        : firstName[0].toUpperCase();

      // ✅ 2. Modern Neutral Icon Style (Slate/Indigo accents)
      const getModernAccent = (initial) => {
        const charCode = initial.charCodeAt(0);
        const accents = [
          "text-indigo-600 bg-indigo-50 border-indigo-100",
          "text-emerald-600 bg-emerald-50 border-emerald-100",
          "text-violet-600 bg-violet-50 border-violet-100",
          "text-rose-600 bg-rose-50 border-rose-100",
          "text-amber-600 bg-amber-50 border-amber-100"
        ];
        return accents[charCode % accents.length];
      };

      const accentClasses = getModernAccent(iconInitial);

      return (
        <div
          key={row.id}
          className={`relative flex flex-col lg:grid lg:grid-cols-12 items-center p-5 md:p-6 lg:px-10 lg:py-6 rounded-[24px] md:rounded-[32px] border-2 transition-all duration-300 ${
            editingId === row.id
              ? "border-indigo-500 bg-white shadow-xl z-10"
              : "bg-white border-slate-50 hover:border-slate-200"
          }`}
        >
          {/* Employee Info Column */}
          <div className="col-span-3 flex items-center gap-4 md:gap-5 w-full mb-4 lg:mb-0">
            {/* ✅ NEW: Modern Neutral Icon */}
            <div
              className={`w-12 h-12 md:w-14 md:h-14 rounded-2xl border-2 flex items-center justify-center font-black text-[13px] md:text-[14px] shadow-sm uppercase transition-transform group-hover:scale-105 ${accentClasses}`}
            >
              {iconInitial}
            </div>

            <div className="flex-1">
              <h6 className="text-[15px] md:text-[16px] font-extrabold text-slate-800 leading-tight">
                {formattedName}
              </h6>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.1em] mt-1 flex items-center gap-1.5">
                <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                {row.dept}
              </p>
            </div>
            <div className="lg:hidden text-[10px] font-black bg-slate-100 px-3 py-1.5 rounded-xl text-slate-500 uppercase border border-slate-200">
              {row.date}
            </div>
          </div>

          {/* Date Column */}
          <div className="hidden lg:block col-span-2 text-[14px] font-bold text-slate-500 tabular-nums">
            {row.date}
          </div>

          {/* Time Inputs Column */}
          <div className="w-full lg:col-span-4 grid grid-cols-2 gap-3 mb-4 lg:mb-0">
            <div className="flex flex-col gap-1">
              <span className="lg:hidden text-[9px] font-black text-slate-400 uppercase ml-1">Check In</span>
              {editingId === row.id ? (
                <input
                  type="text"
                  value={row.in}
                  onChange={(e) => handleInputChange(row.id, "in", e.target.value)}
                  className="w-full text-center py-3 rounded-xl bg-indigo-50/50 border border-indigo-100 text-[12px] font-bold text-indigo-600 outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              ) : (
                <div className="text-center text-[12px] font-bold text-slate-600 bg-slate-50/50 py-3 rounded-xl border border-transparent">
                  {row.in}
                </div>
              )}
            </div>
            <div className="flex flex-col gap-1">
              <span className="lg:hidden text-[9px] font-black text-slate-400 uppercase ml-1">Check Out</span>
              {editingId === row.id ? (
                <input
                  type="text"
                  value={row.out}
                  onChange={(e) => handleInputChange(row.id, "out", e.target.value)}
                  className="w-full text-center py-3 rounded-xl bg-indigo-50/50 border border-indigo-100 text-[12px] font-bold text-indigo-600 outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              ) : (
                <div className="text-center text-[12px] font-bold text-slate-600 bg-slate-50/50 py-3 rounded-xl border border-transparent">
                  {row.out}
                </div>
              )}
            </div>
          </div>

          {/* Hours & Status Column */}
          <div className="w-full lg:col-span-3 flex items-center justify-between lg:justify-end gap-4 mt-2 lg:mt-0 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-100">
            <div className="flex flex-col lg:items-center">
              <span className="lg:hidden text-[9px] font-black text-slate-400 uppercase mb-1">Total Hours</span>
              <span
                className={`text-[14px] md:text-[15px] font-black tabular-nums ${
                  row.hrs === "Invalid Time" ? "text-rose-500" : "text-slate-800"
                }`}
              >
                {row.totalMinutes != null ? formatSmartTime(row.totalMinutes) : row.hrs}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {editingId === row.id ? (
                <select
                  value={row.type}
                  onChange={(e) => handleInputChange(row.id, "type", e.target.value)}
                  className="px-3 py-2 rounded-xl border border-indigo-200 text-[10px] font-black uppercase text-indigo-600 bg-white outline-none shadow-sm"
                >
                  <option value="present">Present</option>
                  <option value="absent">Absent</option>
                  <option value="late">Late</option>
                  <option value="halfday">Half Day</option>
                  <option value="ontime">On Time</option>
                  <option value="onleave">On Leave</option>
                  <option value="overtime">Overtime</option>
                  <option value="earlyleaver">Early Leaver</option>
                  <option value="missedout">Missed Out</option>
                </select>
              ) : (
                <span
                  className={`px-4 py-2 rounded-xl text-[9px] md:text-[10px] font-black uppercase tracking-widest border shadow-sm ${
                    statusStyles[row.type] || "bg-white border-slate-100 text-slate-400"
                  }`}
                >
                  {row.status}
                </span>
              )}

              <div className="flex gap-1">
                {editingId === row.id ? (
                  <button
                    onClick={() => saveRow(row.id)}
                    className="p-2.5 rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 transition-all shadow-md"
                  >
                    <Save size={16} />
                  </button>
                ) : (
                  <button
                    onClick={() => setEditingId(row.id)}
                    className="p-2.5 rounded-xl bg-slate-50 text-slate-400 hover:text-indigo-600 hover:bg-white border border-transparent hover:border-slate-200 transition-all"
                  >
                    <Pencil size={16} />
                  </button>
                )}
                <button
                  onClick={() => deleteRow(row.id)}
                  className="p-2.5 rounded-xl bg-rose-50 text-rose-300 hover:text-rose-600 transition-all border border-transparent hover:border-rose-100"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    })
  )}
</div>

      </div>
    </div>
  );
}
