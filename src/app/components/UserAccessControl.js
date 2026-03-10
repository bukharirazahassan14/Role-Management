"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutGrid,
  Loader2,
  Lock,
  CheckCircle,
  MinusCircle,
  XCircle,
  Users,
  Eye,
  Pencil,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

// NOTE: payslipPermissions array definition (used in renderUserAccess)
const payslipPermissions = [
  { key: "payslipHistory", label: "History" },
  { key: "payslipGenerate", label: "Generate" },
  { key: "monthlySetup", label: "Monthly Setup" },
];

const useSearchParams = () => {
  if (typeof window === "undefined") return new Map();
  return new URLSearchParams(window.location.search);
};

const ACCESS_OPTIONS = [
  {
    level: "Full Access",
    icon: CheckCircle,
    className:
      "bg-green-600 hover:bg-green-700 focus-visible:ring-green-300/70",
  },
  {
    level: "Partial Access",
    icon: MinusCircle,
    className:
      "bg-yellow-500 hover:bg-yellow-600 focus-visible:ring-yellow-300/70",
  },
  {
    level: "No Access",
    icon: XCircle,
    className: "bg-red-600 hover:bg-red-700 focus-visible:ring-red-700/70",
  },
];

const NoDataState = ({ text, icon: Icon }) => (
  <div className="flex flex-col items-center justify-center py-12 text-gray-400">
    <Icon className="w-10 h-10 mb-5" />
    <p className="text-xl font-medium">{text}</p>
  </div>
);

// FINAL FIX: Renamed the function to bypass the redeclaration error entirely.
const areAllPermissionsEnabled = (perms, keys) => {
  if (!perms || !keys || keys.length === 0) return false;
  return keys.every((key) => perms[key] === true);
};

export default function UserAccessControl() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const roleID = searchParams.get("roleID");
  const roleName = searchParams.get("roleName");
  const roleDescription = searchParams.get("roleDescription");
  const profileDisplay = roleDescription || roleName || "Guest User";

  const [accessForms, setAccessForms] = useState([]);
  const [usersInRole, setUsersInRole] = useState([]);
  const [activeTabName, setActiveTabName] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [isUsersCollapsed, setIsUsersCollapsed] = useState(true);

  const [tabAccessLevels, setTabAccessLevels] = useState({});
  const [selectedAccessLevel, setSelectedAccessLevel] = useState(
    ACCESS_OPTIONS[0].level
  );

  // 🚀 UPDATED STATE: userAccess now tracks complex object for Dashboard
  // { enabled: bool, type: string ('admin', 'user', 'hr', or null) }
  const [userAccess, setUserAccess] = useState({});
  const [assetAccess, setAssetAccess] = useState({}); // Simple boolean for Assets Management
  const [rolePermissionAccess, setRolePermissionAccess] = useState({});
  const [profilePermissionAccess, setProfilePermissionAccess] = useState({});
  const [reportPermissionAccess, setReportPermissionAccess] = useState({});
  const [payrollPermissionAccess, setPayrollPermissionAccess] = useState({});
  const [attendanceAccess, setAttendanceAccess] = useState({});

  const [leavePermissionAccess, setLeavePermissionAccess] = useState({});

  const [toast, setToast] = useState({ message: "", type: "" });

  function showToast(message, type = "success") {
    setToast({ message, type });
    setTimeout(() => setToast({ message: "", type: "" }), 4000);
  }

  function parseJwt(token) {
    try {
      const base64Url = token.split(".")[1];
      const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join("")
      );
      return JSON.parse(jsonPayload);
    } catch (err) {
      return null;
    }
  }

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login");
      return;
    }

    const payload = parseJwt(token);
    const now = Math.floor(Date.now() / 1000);

    if (!payload || payload.exp < now) {
      localStorage.removeItem("token");
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    async function fetchAccessControls() {
      try {
        const res = await fetch("/api/UserAccessControl");
        if (!res.ok) throw new Error("Failed to fetch access controls");
        const data = await res.json();
        setAccessForms(data);
        if (data.length > 0) setActiveTabName(data[0].name);
      } catch (error) {
        console.error("Error fetching access controls:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchAccessControls();
  }, []);

  // 🚀 UPDATED: fetchUsersByRole
const fetchUsersByRole = useCallback(async () => {
    if (!roleID) return setUsersInRole([]);
    setLoadingUsers(true);

    try {
      const res = await fetch(
        `/api/UserAccessControl/UserByRoleAPI?roleID=${encodeURIComponent(
          roleID
        )}`
      );
      if (!res.ok) throw new Error("Failed to fetch users");
      const data = await res.json();

      setUsersInRole(data);

      const initialAccess = {}; // For Dashboard: { enabled: bool, type: string }
      const assetAccessState = {}; // For Assets Management: boolean
      const roleAccess = {};
      const profileAccess = {};
      const reportAccess = {};
      const payrollAccess = {};
      const attendanceState = {};
      const leaveState = {}; // 🆕 Added for Leave Management

      // Default keys for simple forms (used for "All or Nothing" check on load)
      const simpleFormKeys = ["view", "edit", "add", "delete"];

      data.forEach((user) => {
        user.forms.forEach((form) => {
          const formName = form.formName;

          // Full Access
          if (form.fullAccess) {
            // --- Dashboard Full Access: Set to 'enabled' and default type ('admin') ---
            if (formName === "Dashboard")
              initialAccess[user.userId] = { enabled: true, type: "admin" };

            if (formName === "Assets Management")
              assetAccessState[user.userId] = true;

            if (formName === "Roles")
              roleAccess[user.userId] = {
                view: true,
                edit: true,
                add: true,
                delete: true,
              };
            if (formName === "Users")
              profileAccess[user.userId] = {
                view: true,
                edit: true,
                add: true,
                delete: true,
              };
            if (formName === "Performance Management")
              reportAccess[user.userId] = {
                view: true,
                edit: true,
                add: true,
                delete: true,
                applyKpi: true,
                applyIncrement: true,
                applyGAP: true,
                applyRPT: true,
              };
            if (formName === "Payroll Setup")
              payrollAccess[user.userId] = {
                setSalary: true,
                payslipHistory: true,
                payslipGenerate: true,
                monthlySetup: true,
              };
            if (formName === "Attendance Management")
              attendanceState[user.userId] = {
                adminPanel: true,
                employeePanel: true,
              };
            // 🆕 Leave Management Full Access
            if (formName === "Leave Management")
              leaveState[user.userId] = {
                leaves: true,
                leaveBalance: true,
                leavePolicy: true,
              };
          }

          // Partial Access
          else if (form.partialAccess?.enabled) {
            const perms = form.partialAccess.permissions || {};

            // --- FIX: Dashboard Partial Access: Read permissions for dashboard type ---
            if (formName === "Dashboard") {
              const isEnabled =
                perms.adminDashboard ||
                perms.userDashboard ||
                perms.hrDashboard;
              let selectedType = null;

              if (perms.adminDashboard) selectedType = "admin";
              else if (perms.userDashboard) selectedType = "user";
              else if (perms.hrDashboard) selectedType = "hr";

              initialAccess[user.userId] = {
                enabled: isEnabled || false,
                type: selectedType,
              };
            }

            if (formName === "Assets Management") {
              assetAccessState[user.userId] = areAllPermissionsEnabled(
                perms,
                simpleFormKeys
              );
            }

            if (formName === "Roles") roleAccess[user.userId] = { ...perms };
            if (formName === "Users") profileAccess[user.userId] = { ...perms };
            if (formName === "Performance Management")
              reportAccess[user.userId] = {
                view: perms.view || false,
                edit: perms.edit || false,
                add: perms.add || false,
                delete: perms.delete || false,
                applyKpi: perms.applyKpi || false,
                applyIncrement: perms.applyIncrement || false,
                applyGAP: perms.applyGAP || false,
                applyRPT: perms.applyRPT || false,
              };
            if (formName === "Payroll Setup")
              payrollAccess[user.userId] = {
                setSalary: perms.setSalary || false,
                payslipHistory: perms.payslipHistory || false,
                payslipGenerate: perms.payslipGenerate || false,
                monthlySetup: perms.monthlySetup || false,
              };

            if (formName === "Attendance Management") {
              attendanceState[user.userId] = {
                adminPanel: perms.adminPanel || false,
                employeePanel: perms.employeePanel || false,
              };
            }

            // 🆕 Leave Management Partial Access
            if (formName === "Leave Management") {
              leaveState[user.userId] = {
                leaves: perms.leaves || false,
                leaveBalance: perms.leaveBalance || false,
                leavePolicy: perms.leavePolicy || false,
              };
            }
          }

          // No Access
          else if (form.noAccess) {
            if (formName === "Dashboard")
              initialAccess[user.userId] = { enabled: false, type: null };

            if (formName === "Assets Management")
              assetAccessState[user.userId] = false;

            const noPerms = { view: false, edit: false, add: false, delete: false };
            const noPerms_report = {
              view: false, edit: false, add: false, delete: false,
              applyKpi: false, applyIncrement: false, applyGAP: false, applyRPT: false,
            };
            const noPerms_payroll = {
              setSalary: false, payslipHistory: false, payslipGenerate: false, monthlySetup: false,
            };

            if (formName === "Roles") roleAccess[user.userId] = noPerms;
            if (formName === "Users") profileAccess[user.userId] = noPerms;
            if (formName === "Performance Management")
              reportAccess[user.userId] = noPerms_report;
            if (formName === "Payroll Setup")
              payrollAccess[user.userId] = noPerms_payroll;
            if (formName === "Attendance Management")
              attendanceState[user.userId] = { adminPanel: false, employeePanel: false };
            // 🆕 Leave Management No Access
            if (formName === "Leave Management")
              leaveState[user.userId] = { leaves: false, leaveBalance: false, leavePolicy: false };
          }
        });
      });

      // MODIFIED: Apply all states
      setUserAccess(initialAccess);
      setAssetAccess(assetAccessState);
      setRolePermissionAccess(roleAccess);
      setProfilePermissionAccess(profileAccess);
      setReportPermissionAccess(reportAccess);
      setPayrollPermissionAccess(payrollAccess);
      setAttendanceAccess(attendanceState);
      setLeavePermissionAccess(leaveState); // 🆕 Update Leave state

      // ✅ Determine Access Level for active tab (auto-select)
      if (activeTabName) {
        const selectedForm = data
          ?.flatMap((u) => u.forms || [])
          .find((f) => f.formName === activeTabName);

        let level = "No Access";
        if (selectedForm?.fullAccess) level = "Full Access";
        else if (selectedForm?.partialAccess?.enabled) level = "Partial Access";
        else if (selectedForm?.noAccess) level = "No Access";

        setSelectedAccessLevel(level);

        setTabAccessLevels((prev) => ({
          ...prev,
          [activeTabName]: level,
        }));
      }
    } catch (error) {
      console.error("Error fetching users by role:", error);
      setUsersInRole([]);
    } finally {
      setLoadingUsers(false);
    }
  }, [roleID, activeTabName]);

  useEffect(() => {
    if (!roleID) return;
    fetchUsersByRole();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleID]);

  // ⬇️ Handle Tab Click Logic (Full / Partial / No Access Auto Select)
  const handleTabClick = (tabName) => {
    setActiveTabName(tabName);

    // ✅ Find the selected form by name (fixed: using .forms not .formAccess)
    const selectedForm = usersInRole
      ?.flatMap((u) => u.forms || [])
      .find((f) => f.formName === tabName);

    // ✅ Determine Access Level
    let level = "No Access";
    if (selectedForm?.fullAccess) level = "Full Access";
    else if (selectedForm?.partialAccess?.enabled) level = "Partial Access";
    else if (selectedForm?.noAccess) level = "No Access";

    setSelectedAccessLevel(level);

    // ✅ Remember each tab’s chosen access
    setTabAccessLevels((prev) => ({
      ...prev,
      [tabName]: level,
    }));
  };

  // --- NEW DASHBOARD TOGGLE FUNCTIONS ---

  /**
   * Toggles the main enabled state of the dashboard access.
   * If enabled, defaults to 'admin' type if none is set.
   * If disabled, sets type to null.
   */
  const toggleDashboardMainAccess = (userId) => {
    setUserAccess((prev) => {
      const current = prev[userId] || { enabled: false, type: null };
      const newEnabled = !current.enabled;

      return {
        ...prev,
        [userId]: {
          enabled: newEnabled,
          // If enabling, keep the existing type (or default to 'admin'). If disabling, clear the type.
          type: newEnabled ? current.type || "admin" : null,
        },
      };
    });
  };

  /**
   * Sets the specific dashboard type. Automatically enables main access.
   * If the currently selected type is clicked, it toggles off (sets to null).
   */
  const setDashboardType = (userId, type) => {
    setUserAccess((prev) => {
      const currentType = prev[userId]?.type;
      const newType = currentType === type ? null : type; // Toggle off if already selected

      return {
        ...prev,
        [userId]: {
          // Enabled is true if a type is selected, false if toggled off (newType is null)
          enabled: newType !== null,
          type: newType,
        },
      };
    });
  };

  // --- ACCESS CHECK CONDITIONS (Kept from Part A for renderUserAccess logic) ---
  const isAssetsOrDashboard =
    activeTabName === "Dashboard" || activeTabName === "Assets Management";

  // Full Access Checks
  const shouldShowCheck =
    isAssetsOrDashboard && selectedAccessLevel === "Full Access";
  const shouldShowRoleCheck =
    activeTabName === "Roles" && selectedAccessLevel === "Full Access";
  const shouldShowProfileCheck =
    activeTabName === "Users" && selectedAccessLevel === "Full Access";
  const shouldShowReportCheck =
    activeTabName === "Performance Management" &&
    selectedAccessLevel === "Full Access";
  const shouldShowPayrollCheck =
    activeTabName === "Payroll Setup" && selectedAccessLevel === "Full Access";
  const shouldShowAttendanceCheck =
    activeTabName === "Attendance Management" &&
    selectedAccessLevel === "Full Access";

  // Partial Access Checks
  // NOTE: shouldShowCheckboxes is deprecated as Dashboard is now complex. Only use for Assets Management.
  const shouldShowAssetsCheckboxes =
    activeTabName === "Assets Management" &&
    selectedAccessLevel === "Partial Access";

  const shouldShowRolePermissions =
    activeTabName === "Roles" && selectedAccessLevel === "Partial Access";
  const shouldShowProfilePermissions =
    activeTabName === "Users" && selectedAccessLevel === "Partial Access";
  const shouldShowReportPermissions =
    activeTabName === "Performance Management" &&
    selectedAccessLevel === "Partial Access";
  const shouldShowPayrolltPermissions =
    activeTabName === "Payroll Setup" &&
    selectedAccessLevel === "Partial Access";
  const shouldShowAttendancePermissions =
    activeTabName === "Attendance Management" &&
    selectedAccessLevel === "Partial Access";

  // No Access Checks
  const shouldShowRedX =
    isAssetsOrDashboard && selectedAccessLevel === "No Access";
  const shouldShowRedX_Role =
    activeTabName === "Roles" && selectedAccessLevel === "No Access";
  const shouldShowRedX_Profile =
    activeTabName === "Users" && selectedAccessLevel === "No Access";
  const shouldShowRedX_Report =
    activeTabName === "Performance Management" &&
    selectedAccessLevel === "No Access";
  const shouldShowRedX_Payroll =
    activeTabName === "Payroll Setup" && selectedAccessLevel === "No Access";
  const shouldShowRedX_Attendance =
    activeTabName === "Attendance Management" &&
    selectedAccessLevel === "No Access";

  const toggleCheckbox = (userId) => {
    // Only used for Assets Management now
    if (activeTabName === "Assets Management") {
      setAssetAccess((prev) => ({ ...prev, [userId]: !prev[userId] }));
    }
  };

  const toggleRolePermission = (userId, permission) => {
    setRolePermissionAccess((prev) => ({
      ...prev,
      [userId]: {
        ...prev[userId],
        [permission]: !prev[userId][permission],
      },
    }));
  };

  const toggleProfilePermission = (userId, permission) => {
    setProfilePermissionAccess((prev) => ({
      ...prev,
      [userId]: {
        ...prev[userId],
        [permission]: !prev[userId][permission],
      },
    }));
  };

  const toggleReportPermission = (userId, permission) => {
    setReportPermissionAccess((prev) => ({
      ...prev,
      [userId]: {
        ...prev[userId],
        [permission]: !prev[userId][permission],
      },
    }));
  };

  const togglePayrollPermission = (userId, permission) => {
    setPayrollPermissionAccess((prev) => ({
      ...prev,
      [userId]: {
        ...prev[userId],
        [permission]: !prev[userId][permission],
      },
    }));
  };

  const toggleAttendance = (userId, field) => {
    setAttendanceAccess((prev) => ({
      ...prev,
      [userId]: { ...prev[userId], [field]: !prev[userId][field] },
    }));
  };

  // --- Render User Access ---
  const renderUserAccess = (user) => {
    // 🚀 UPDATED DASHBOARD PARTIAL ACCESS DESIGN (Main Checkbox + Horizontal Buttons)
    if (
      activeTabName === "Dashboard" &&
      selectedAccessLevel === "Partial Access"
    ) {
      const accessState = userAccess[user.userId] || {
        enabled: false,
        type: null,
      };
      const { enabled: mainEnabled, type: selectedType } = accessState;

      const dashboardOptions = [
        { key: "admin", label: "Admin" },
        { key: "hr", label: "HR" },
        { key: "user", label: "User" },
      ];

      return (
        <div className="w-full flex flex-col items-end gap-3">
          {/* 1. Main Enable Checkbox (Restored) */}
          <div
            className="flex items-center justify-between w-full max-w-sm px-4 py-2 bg-indigo-50 border border-indigo-200 rounded-lg cursor-pointer transition-shadow hover:shadow-md"
            onClick={(e) => {
              // Toggle main access only if click is not on the input itself
              if (e.target.type !== "checkbox") {
                toggleDashboardMainAccess(user.userId);
              }
            }}
          >
            <label className="text-sm font-bold text-indigo-700 select-none">
              Enable Dashboard Access
            </label>

            <input
              type="checkbox"
              checked={mainEnabled}
              onChange={() => toggleDashboardMainAccess(user.userId)}
              className="w-5 h-5 accent-indigo-600 cursor-pointer"
            />
          </div>

          {/* 2. Dashboard Type Selection (Horizontal Buttons) */}
          <div
            className={`flex items-center gap-3 justify-start p-3 bg-white rounded-xl border border-gray-200 transition-all duration-300 ${
              mainEnabled
                ? "opacity-100 shadow-inner"
                : "opacity-60 pointer-events-none bg-gray-100"
            }`}
          >
            {dashboardOptions.map(({ key, label }) => {
              const active = selectedType === key;

              return (
                <button
                  key={key}
                  onClick={() => setDashboardType(user.userId, key)}
                  disabled={!mainEnabled} // Disabled when main toggle is off
                  className={`cursor-pointer cursor-pointer flex items-center gap-2 px-3 py-1.5 rounded-lg 
                                text-sm font-semibold transition-all duration-200 shadow-sm
                                ${
                                  active
                                    ? "bg-indigo-600 text-white hover:bg-indigo-700"
                                    : "bg-gray-100 text-gray-600 border border-gray-300 hover:bg-indigo-50"
                                }`}
                >
                  <span>{label}</span>
                  {/* Small indicator for selected type */}
                  <span
                    className={`w-2 h-2 rounded-full ${
                      active ? "bg-green-300" : "bg-gray-400"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // --- Partial Access - Attendance Management (Modern Toggles) ---
    if (
      activeTabName === "Attendance Management" &&
      selectedAccessLevel === "Partial Access"
    ) {
      const perms = attendanceAccess[user.userId] || {
        adminPanel: false,
        employeePanel: false,
      };

      return (
        <div className="flex items-center gap-8 bg-gray-50 px-6 py-2 rounded-2xl border border-gray-100">
          {/* Admin Panel Toggle */}
          <div
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => toggleAttendance(user.userId, "adminPanel")}
          >
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider group-hover:text-indigo-600 transition-colors">
              Admin Panel
            </span>
            <div
              className={`w-10 h-5 flex items-center rounded-full p-1 transition-all duration-300 ${
                perms.adminPanel ? "bg-indigo-600" : "bg-gray-300"
              }`}
            >
              <div
                className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform duration-300 ${
                  perms.adminPanel ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </div>
          </div>

          {/* Employee Panel Toggle */}
          <div
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => toggleAttendance(user.userId, "employeePanel")}
          >
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider group-hover:text-purple-600 transition-colors">
              Employee Panel
            </span>
            <div
              className={`w-10 h-5 flex items-center rounded-full p-1 transition-all duration-300 ${
                perms.employeePanel ? "bg-purple-600" : "bg-gray-300"
              }`}
            >
              <div
                className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform duration-300 ${
                  perms.employeePanel ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </div>
          </div>
        </div>
      );
    }

    // 🚀 NEW: Partial Access - Leave Management (Modern Toggles)
    if (
      activeTabName === "Leave Management" &&
      selectedAccessLevel === "Partial Access"
    ) {
      const perms = leavePermissionAccess[user.userId] || {
        leaves: false,
        leaveBalance: false,
        leavePolicy: false,
      };
      const leaveItems = [
        { key: "leaves", label: "Leaves", color: "bg-blue-600" },
        { key: "leaveBalance", label: "Leave Balance", color: "bg-emerald-600" },
        { key: "leavePolicy", label: "Leave Policy", color: "bg-purple-600" },
      ];

      return (
        <div className="flex flex-wrap items-center gap-4 bg-gray-50 px-6 py-3 rounded-2xl border border-gray-100 shadow-inner">
          {leaveItems.map(({ key, label, color }) => (
            <div
              key={key}
              className="flex items-center gap-3 cursor-pointer group"
              onClick={() => {
                setLeavePermissionAccess((prev) => ({
                  ...prev,
                  [user.userId]: {
                    ...prev[user.userId],
                    [key]: !prev[user.userId][key],
                  },
                }));
              }}
            >
              <span className="text-[11px] font-black text-gray-500 uppercase tracking-widest group-hover:text-indigo-600 transition-colors">
                {label}
              </span>
              <div
                className={`w-10 h-5 flex items-center rounded-full p-1 transition-all duration-300 ${
                  perms[key] ? color : "bg-gray-300"
                }`}
              >
                <div
                  className={`bg-white w-3 h-3 rounded-full shadow-md transform transition-transform duration-300 ${
                    perms[key] ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </div>
            </div>
          ))}
        </div>
      );
    }

    // No Access (Red X) - Covers Dashboard AND Assets Management
    if (shouldShowRedX) return <XCircle className="w-5 h-5 text-red-500" />;
    if (shouldShowRedX_Role)
      return <XCircle className="w-5 h-5 text-red-500" />;
    if (shouldShowRedX_Profile)
      return <XCircle className="w-5 h-5 text-red-500" />;
    if (shouldShowRedX_Report)
      return <XCircle className="w-5 h-5 text-red-500" />;
    if (shouldShowRedX_Payroll)
      return <XCircle className="w-5 h-5 text-red-500" />;
    if (shouldShowRedX_Attendance)
      return <XCircle className="w-5 h-5 text-red-500" />;

    // Full Access (Green Check) - Covers Dashboard AND Assets Management
    if (shouldShowCheck)
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (shouldShowPayrollCheck)
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (shouldShowRoleCheck)
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (shouldShowProfileCheck)
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (shouldShowReportCheck)
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (shouldShowAttendanceCheck)
      return <CheckCircle className="w-5 h-5 text-green-500" />;

    // Partial Access - Assets Management (Simple Checkbox)
    if (shouldShowAssetsCheckboxes)
      return (
        <input
          type="checkbox"
          checked={assetAccess[user.userId] || false} // Read from assetAccess
          onChange={() => toggleCheckbox(user.userId)}
          className="w-5 h-5 accent-indigo-600 cursor-pointer"
        />
      );

    // ✅ Partial Access - Payroll Setup (HORIZONTAL ROW VERSION)
    if (shouldShowPayrolltPermissions) {
      const perms = payrollPermissionAccess[user.userId] || {};

      const payrollItems = [
        { key: "payslipHistory", label: "History" },
        { key: "payslipGenerate", label: "Generate" },
        { key: "monthlySetup", label: "Monthly Setup" },
      ];

      return (
        <div className="w-full flex flex-col gap-4">
          {/* 🔵 Set Salary (Top Single Toggle) */}
          <div
            className="flex items-center justify-between px-4 py-3 rounded-xl 
        bg-indigo-50 border border-indigo-200 shadow-sm cursor-pointer"
            onClick={(e) => {
              if (e.target.type !== "checkbox") {
                togglePayrollPermission(user.userId, "setSalary");
              }
            }}
          >
            <span className="text-sm font-bold text-indigo-700">
              Set / Modify Salary
            </span>

            <input
              type="checkbox"
              checked={perms.setSalary || false}
              onChange={() => togglePayrollPermission(user.userId, "setSalary")}
              className="w-5 h-5 accent-indigo-600 cursor-pointer"
            />
          </div>

          {/* 🔷 Payslip Permissions — HORIZONTAL ROW */}
          <div className="flex items-center gap-4 justify-start px-2">
            {payrollItems.map(({ key, label }) => {
              const active = perms[key] || false;

              return (
                <button
                  key={key}
                  onClick={() => togglePayrollPermission(user.userId, key)}
                  className={`cursor-pointer flex items-center gap-2 px-4 py-2 rounded-lg 
              text-sm font-semibold transition-all duration-200
              ${
                active
                  ? "bg-indigo-600 text-white shadow-md"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
                >
                  <span>{label}</span>

                  {/* Small indicator */}
                  <span
                    className={`w-2 h-2 rounded-full ${
                      active ? "bg-green-300" : "bg-gray-400"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // Partial Access - Users (Toggles)
    if (shouldShowProfilePermissions) {
      const perms = profilePermissionAccess[user.userId] || {};

      // Define the permissions
      const permissionsData = [
        { key: "view", Icon: Eye, color: "text-blue-500", label: "View" },
        { key: "edit", Icon: Pencil, color: "text-yellow-600", label: "Edit" },
        { key: "add", Icon: Plus, color: "text-green-600", label: "Add" },
        { key: "delete", Icon: Trash2, color: "text-red-600", label: "Delete" },
      ];

      return (
        <div className="flex items-center gap-2 p-2">
          {permissionsData.map(({ key, Icon, label }) => {
            const isActive = perms[key] || false;

            return (
              <button
                key={key}
                onClick={() => toggleProfilePermission(user.userId, key)}
                title={`${label} permission`}
                className={`
              cursor-pointer p-2 rounded-lg transition-all duration-150 ease-in-out
              ${
                isActive
                  ? `bg-indigo-600 shadow-md text-white`
                  : `bg-gray-100 hover:bg-gray-200 text-gray-500`
              }
              flex items-center justify-center w-8 h-8 flex-shrink-0
            `}
              >
                <Icon className="w-5 h-5" />
              </button>
            );
          })}
        </div>
      );
    }

    // Partial Access - Roles (Toggles)
    if (shouldShowRolePermissions) {
      const perms = rolePermissionAccess[user.userId] || {};

      const permissionsData = [
        { key: "view", Icon: Eye, color: "text-blue-500", label: "View" },
        { key: "edit", Icon: Pencil, color: "text-yellow-600", label: "Edit" },
        { key: "add", Icon: Plus, color: "text-green-600", label: "Add" },
        { key: "delete", Icon: Trash2, color: "text-red-600", label: "Delete" },
      ];

      return (
        <div className="flex items-center gap-2 p-2">
          {permissionsData.map(({ key, Icon, label }) => {
            const isActive = perms[key] || false;

            return (
              <button
                key={key}
                onClick={() => toggleRolePermission(user.userId, key)}
                title={`${label} permission`}
                className={`
              cursor-pointer p-2 rounded-lg transition-all duration-150 ease-in-out
              ${
                isActive
                  ? `bg-indigo-600 shadow-md text-white`
                  : `bg-gray-100 hover:bg-gray-200 text-gray-500`
              }
              flex items-center justify-center w-8 h-8 flex-shrink-0
            `}
              >
                <Icon className="w-5 h-5" />
              </button>
            );
          })}
        </div>
      );
    }

    // Partial Access - Performance Management (Checkboxes/Toggles)
    if (shouldShowReportPermissions) {
      const perms = reportPermissionAccess[user.userId] || {};

      const permissionsData = [
        { key: "view", Icon: Eye, color: "text-blue-500", label: "View" },
        { key: "edit", Icon: Pencil, color: "text-yellow-600", label: "Edit" },
        { key: "add", Icon: Plus, color: "text-green-600", label: "Add" },
        { key: "delete", Icon: Trash2, color: "text-red-600", label: "Delete" },
      ];

      return (
        <div className="w-full max-w-md">
          <div
            className="flex flex-col gap-3 p-4 border border-indigo-200 rounded-xl shadow-lg 
                   bg-white hover:shadow-xl transition-all duration-300 ease-in-out"
          >
            <div className="flex justify-between items-center w-full">
              <span className="text-sm font-semibold text-gray-700">
                Performance Evaluation:
              </span>
              <div className="flex gap-2">
                {permissionsData.map(({ key, Icon, label }) => {
                  const isActive = perms[key] || false;
                  return (
                    <button
                      key={key}
                      onClick={() => toggleReportPermission(user.userId, key)}
                      title={`Toggle ${label} permission`}
                      className={`
                    cursor-pointer p-2 rounded-full transition-all duration-200 ease-in-out
                    ${
                      isActive
                        ? `bg-indigo-600 text-white shadow-md hover:bg-indigo-700`
                        : `bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-700`
                    }
                    flex items-center justify-center w-8 h-8 flex-shrink-0
                  `}
                    >
                      <Icon className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="w-full h-px bg-indigo-100 mt-5 mb-5"></div>

          <div
            className="flex items-center justify-between cursor-pointer group w-full mb-2"
            onClick={(e) => {
              if (e.target.type !== "checkbox") {
                toggleReportPermission(user.userId, "applyKpi");
              }
            }}
          >
            <label
              htmlFor={`applyKpiScoring-${user.userId}`}
              className="text-sm font-bold text-indigo-700 select-none flex items-center gap-2"
            >
              <span className="inline-block bg-indigo-100 text-indigo-600 px-3 py-1 rounded-full text-[12px] font-extrabold">
                KPI
              </span>
              Enable PMS
            </label>

            <input
              type="checkbox"
              id={`applyKpiScoring-${user.userId}`}
              className="
              appearance-none w-5 h-5 border-2 border-indigo-400 rounded-md 
              checked:bg-indigo-600 checked:border-indigo-600 
              hover:border-indigo-500 transition-all duration-200 
              cursor-pointer shadow-sm focus:ring-2 focus:ring-indigo-300
            "
              checked={perms.applyKpi || false}
              onChange={() => toggleReportPermission(user.userId, "applyKpi")}
            />
          </div>

          <div
            className="flex items-center justify-between cursor-pointer group w-full"
            onClick={(e) => {
              if (e.target.type !== "checkbox") {
                toggleReportPermission(user.userId, "applyIncrement");
              }
            }}
          >
            <label
              htmlFor={`applyIncrement-${user.userId}`}
              className="text-sm font-bold text-indigo-700 select-none flex items-center gap-2"
            >
              <span className="inline-block bg-indigo-100 text-indigo-600 px-3 py-1 rounded-full text-[12px] font-extrabold">
                INC
              </span>
              Enable Increment
            </label>

            <input
              type="checkbox"
              id={`applyIncrement-${user.userId}`}
              className="
              appearance-none w-5 h-5 border-2 border-indigo-400 rounded-md 
              checked:bg-indigo-600 checked:border-indigo-600 
              hover:border-indigo-500 transition-all duration-200 
              cursor-pointer shadow-sm focus:ring-2 focus:ring-indigo-300
            "
              checked={perms.applyIncrement || false}
              onChange={() =>
                toggleReportPermission(user.userId, "applyIncrement")
              }
            />
          </div>

          <div
            className="flex items-center justify-between cursor-pointer group w-full mt-2"
            onClick={(e) => {
              if (e.target.type !== "checkbox") {
                toggleReportPermission(user.userId, "applyGAP");
              }
            }}
          >
            <label
              htmlFor={`applyGAP-${user.userId}`}
              className="text-sm font-bold text-indigo-700 select-none flex items-center gap-2"
            >
              <span className="inline-block bg-indigo-100 text-indigo-600 px-2 py-1 rounded-full text-[12px] font-extrabold">
                GAP
              </span>
              Enable Goal Setting
            </label>

            <input
              type="checkbox"
              id={`applyGAP-${user.userId}`}
              className="
              appearance-none w-5 h-5 border-2 border-indigo-400 rounded-md 
              checked:bg-indigo-600 checked:border-indigo-600 
              hover:border-indigo-500 transition-all duration-200 
              cursor-pointer shadow-sm focus:ring-2 focus:ring-indigo-300
            "
              checked={perms.applyGAP || false}
              onChange={() => toggleReportPermission(user.userId, "applyGAP")}
            />
          </div>

          <div
            className="flex items-center justify-between cursor-pointer group w-full mt-2"
            onClick={(e) => {
              if (e.target.type !== "checkbox") {
                toggleReportPermission(user.userId, "applyRPT");
              }
            }}
          >
            <label
              htmlFor={`applyRPT-${user.userId}`}
              className="text-sm font-bold text-indigo-700 select-none flex items-center gap-2"
            >
              <span className="inline-block bg-indigo-100 text-indigo-600 px-2 py-1 rounded-full text-[12px] font-extrabold">
                RPT
              </span>
              Enable Report
            </label>

            <input
              type="checkbox"
              id={`applyRPT-${user.userId}`}
              className="
              appearance-none w-5 h-5 border-2 border-indigo-400 rounded-md 
              checked:bg-indigo-600 checked:border-indigo-600 
              hover:border-indigo-500 transition-all duration-200 
              cursor-pointer shadow-sm focus:ring-2 focus:ring-indigo-300
            "
              checked={perms.applyRPT || false}
              onChange={() => toggleReportPermission(user.userId, "applyRPT")}
            />
          </div>
        </div>
      );
    }

    return null;
  };

  // 🚀 UPDATED: handleUpdateAccess
  const handleUpdateAccess = async (userId) => {
    try {
      const activeForm = accessForms.find((f) => f.name === activeTabName);
      const formId = activeForm?._id;
      const userIds = userId;

      let accessMap = {};
      let userAccessValue;
      let selectedAccess = selectedAccessLevel; // Default to the selected global level

      // --- FIX & UPDATE: Logic for Dashboard (Main Checkbox + Horizontal Buttons) ---
      if (activeTabName === "Dashboard") {
        const accessState = userAccess[userId] || {
          enabled: false,
          type: null,
        };
        const { enabled, type } = accessState;

        if (!enabled || !type) {
          selectedAccess = "No Access";
          userAccessValue = false; // Corresponds to `noAccess: true` on backend
        }
        else {
          selectedAccess = "Partial Access";
          userAccessValue = {
            view: false,
            edit: false,
            add: false,
            delete: false,
            adminDashboard: type === "admin",
            userDashboard: type === "user",
            hrDashboard: type === "hr",
          };
        }
      }
      // --- Assets Management ---
      else if (activeTabName === "Assets Management") {
        accessMap = assetAccess;
        userAccessValue = accessMap[userId] || false;

        if (userAccessValue) {
          selectedAccess = "Full Access";
        } else {
          selectedAccess = "No Access";
        }
      } else if (activeTabName === "Roles") {
        accessMap = rolePermissionAccess;
        userAccessValue = accessMap[userId];
        selectedAccess = areAllPermissionsEnabled(userAccessValue, [
          "view",
          "edit",
          "add",
          "delete",
        ])
          ? "Full Access"
          : "Partial Access";
      } else if (activeTabName === "Users") {
        accessMap = profilePermissionAccess;
        userAccessValue = accessMap[userId];
        selectedAccess = areAllPermissionsEnabled(userAccessValue, [
          "view",
          "edit",
          "add",
          "delete",
        ])
          ? "Full Access"
          : "Partial Access";
      } else if (activeTabName === "Performance Management") {
        accessMap = reportPermissionAccess;
        userAccessValue = accessMap[userId];
        const reportKeys = [
          "view",
          "edit",
          "add",
          "delete",
          "applyKpi",
          "applyIncrement",
          "applyGAP",
          "applyRPT",
        ];
        selectedAccess = areAllPermissionsEnabled(userAccessValue, reportKeys)
          ? "Full Access"
          : "Partial Access";
      } else if (activeTabName === "Payroll Setup") {
        accessMap = payrollPermissionAccess;
        userAccessValue = accessMap[userId];
        const payrollKeys = [
          "setSalary",
          "payslipHistory",
          "payslipGenerate",
          "monthlySetup",
        ];
        selectedAccess = areAllPermissionsEnabled(userAccessValue, payrollKeys)
          ? "Full Access"
          : "Partial Access";
      } else if (activeTabName === "Attendance Management") {
        const perms = attendanceAccess[userId];
        userAccessValue = {
          adminPanel: perms.adminPanel,
          employeePanel: perms.employeePanel,
        };
        selectedAccess =
          perms.adminPanel && perms.employeePanel
            ? "Full Access"
            : "Partial Access";
      } 
      // 🆕 Added: Leave Management Logic
      else if (activeTabName === "Leave Management") {
        const perms = leavePermissionAccess[userId] || {};
        userAccessValue = {
          leaves: perms.leaves || false,
          leaveBalance: perms.leaveBalance || false,
          leavePolicy: perms.leavePolicy || false,
        };
        // If all three are checked, it's Full Access, otherwise Partial
        selectedAccess = (perms.leaves && perms.leaveBalance && perms.leavePolicy)
          ? "Full Access"
          : "Partial Access";
      }

      console.log("🔍 Sending userAccess:", userAccessValue);
      console.log("🔍 Calculated Access Level:", selectedAccess);

      const res = await fetch("/api/UserAccessControl/updatesingleaccess", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formId,
          userIds,
          selectedAccessLevel: selectedAccess,
          userAccessValue,
        }),
      });

      const data = await res.json();
      console.log("✅ API Response:", data);

      if (res.ok) showToast("✅ Access levels updated successfully", "success");
      else showToast(`❌ ${data.message}`, "error");
    } catch (error) {
      console.error("⚠️ Error:", error);
      showToast("⚠️ Something went wrong", "error");
    }
  };

  const handleUpdateAllAccess = async () => {
    try {
      const activeForm = accessForms.find((f) => f.name === activeTabName);
      const formId = activeForm?._id;
      const userIds = usersInRole.map((u) => u._id || u.userId);

      const res = await fetch("/api/UserAccessControl/updatefullaccess", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formId,
          userIds,
          selectedAccessLevel, // Uses the main selector value: "Full Access" or "No Access"
        }),
      });

      const data = await res.json();
      console.log("✅ Response:", data);

      if (res.ok) {
        showToast("✅ Access levels updated successfully", "success");
        // Refetch users to show updated status after full update
        fetchUsersByRole();
      } else {
        showToast("❌ Failed to update access levels", "error");
      }
    } catch (error) {
      console.error(error);
      showToast("⚠️ Something went wrong", "error");
    }
  };

  return (
    <>
      {/* 🌟 Toast Notification */}
      {toast.message && (
        <div
          className={`cursor-default select-none fixed top-6 right-6 z-[9999] px-5 py-3 rounded-xl shadow-lg border text-sm font-medium backdrop-blur-md 
        transition-all duration-700 transform animate-slide-in 
        ${
          toast.type === "success"
            ? "bg-green-50 border-green-300 text-green-800"
            : toast.type === "error"
            ? "bg-red-50 border-red-300 text-red-800"
            : "bg-yellow-50 border-yellow-300 text-yellow-800"
        }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === "success" && (
              <CheckCircle className="w-5 h-5 text-green-600" />
            )}
            {toast.type === "error" && (
              <XCircle className="w-5 h-5 text-red-600" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <div className="cursor-default select-none w-full min-h-screen flex flex-col items-center bg-gradient-to-br from-indigo-50 to-gray-100 p-4 sm:p-6 md:p-10 font-sans">
        <div className="w-full max-w-8xl mt-2">
          {/* Header */}
          <header className="flex justify-center mb-6">
            <div className="flex items-center space-x-3 px-6 py-3 bg-white/90 backdrop-blur-lg border border-indigo-200 rounded-full shadow-lg hover:shadow-indigo-300/50 transition">
              <Lock className="w-5 h-5 text-indigo-600" />
              <span className="text-base sm:text-lg font-semibold text-gray-800">
                Access Users:{" "}
                <span className="text-indigo-700 font-bold">
                  {profileDisplay}
                </span>
              </span>

              {/* 🔄 Refresh Button */}
              <button
                onClick={fetchUsersByRole}
                disabled={loadingUsers}
                className={`cursor-pointer ml-3 group relative flex items-center justify-center gap-2 px-4 py-2 
    rounded-full bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 
    hover:from-indigo-600 hover:via-purple-600 hover:to-pink-600 
    transition-all duration-500 shadow-lg hover:shadow-xl overflow-hidden
    ${loadingUsers ? "opacity-70 cursor-wait" : "opacity-100"}`}
                title="Refresh Data"
              >
                {/* ✨ Animated glow */}
                <div className="absolute inset-0 rounded-full bg-white/10 blur-md animate-pulse" />

                {/* 🔄 Icon */}
                <Loader2
                  className={`relative z-10 w-5 h-5 text-white transition-transform duration-500 
      ${loadingUsers ? "animate-spin-slow" : "group-hover:rotate-180"}`}
                />

                {/* 💬 Text Label */}
                <span
                  className={`relative z-10 text-white text-sm font-medium 
      transition-all duration-500 ease-in-out 
      ${
        loadingUsers ? "opacity-0 w-0" : "opacity-100 group-hover:translate-x-1"
      }`}
                >
                  {loadingUsers ? "" : "Refresh"}
                </span>
              </button>
            </div>
          </header>

          {/* Main Card */}
          <div className="bg-white/95 rounded-3xl shadow-xl p-8 sm:p-10 border border-gray-100 w-full ">
            {loading ? (
              <NoDataState
                text="Loading access modules..."
                icon={({ className }) => (
                  <Loader2 className={`animate-spin ${className}`} />
                )}
              />
            ) : accessForms.length === 0 ? (
              <NoDataState
                text="No active access control modules found."
                icon={LayoutGrid}
              />
            ) : (
              <>
                {/* Tabs */}
                <div className="flex flex-wrap justify-center gap-4 mb-8 border-b pb-4 border-gray-100">
                  {accessForms.map((item) => (
                    <button
                      key={item._id}
                      onClick={() => handleTabClick(item.name)}
                      className={`cursor-pointer relative px-5 py-2 text-sm sm:text-base rounded-lg font-semibold transition-all duration-300 flex items-center space-x-2 
        ${
          activeTabName === item.name
            ? "bg-gradient-to-r from-indigo-600 to-purple-500 text-white shadow-md transform scale-[1.03]"
            : "bg-gray-100 text-gray-600 hover:bg-indigo-50 hover:text-indigo-700"
        }`}
                    >
                      {/* MODIFIED: Check for icon type */}
                      {item.icon === "LayoutGrid" ||
                      item.name === "Dashboard" ||
                      item.name === "Assets Management" ? (
                        <LayoutGrid className="w-4 h-4" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                      <span>{item.name}</span>
                      {activeTabName === item.name && (
                        <span className="absolute bottom-[-16px] left-1/2 -translate-x-1/2 w-0 h-0 border-x-8 border-x-transparent border-t-8 border-t-indigo-600"></span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Access Selector */}
                <div className="space-y-6 mb-8">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {ACCESS_OPTIONS.map((option) => {
                      const Icon = option.icon;
                      const isActive = selectedAccessLevel === option.level;

                      return (
                        <button
                          key={option.level}
                          onClick={() => {
                            setSelectedAccessLevel(option.level);
                            setTabAccessLevels((prev) => ({
                              ...prev,
                              [activeTabName]: option.level, // remember this tab’s chosen level
                            }));
                          }}
                          className={`cursor-pointer relative p-3 rounded-xl border-2 text-center transition-all duration-300 shadow-md 
                          ${
                            isActive
                              ? `border-indigo-400 ${option.className} text-white transform scale-[1.03]`
                              : "bg-white border-gray-200 text-gray-800 hover:bg-indigo-50"
                          }`}
                        >
                          <div className="flex items-center justify-center space-x-2">
                            <Icon className="w-5 h-5" />
                            <span className="text-sm font-extrabold leading-tight">
                              {option.level}
                            </span>
                          </div>

                          {isActive && (
                            <div className="absolute top-1 right-1 p-1 bg-white rounded-full shadow-md">
                              <CheckCircle className="w-3 h-3 text-indigo-500" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Users Section */}
                <div className="w-full mt-2 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition">
                  <button
                    onClick={() => setIsUsersCollapsed(!isUsersCollapsed)}
                    className="cursor-pointer w-full flex justify-between items-center px-5 py-3 bg-white hover:bg-gray-50 transition"
                  >
                    <div className="flex items-center gap-2">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100">
                        <Users className="w-5 h-5 text-indigo-600" />
                      </div>
                      <h2 className="text-sm sm:text-base font-semibold text-gray-800">
                        Users Assigned{" "}
                        <span className="text-indigo-500">
                          ({usersInRole.length})
                        </span>
                      </h2>
                    </div>

                    {isUsersCollapsed ? (
                      <ChevronDown className="w-5 h-5 text-gray-500" />
                    ) : (
                      <ChevronUp className="w-5 h-5 text-gray-500" />
                    )}
                  </button>

                  <div
                    className={`transition-all duration-300 overflow-hidden ${
                      isUsersCollapsed
                        ? "max-h-0 opacity-0"
                        : "max-h-[450px] opacity-100"
                    }`}
                  >
                    <div className="px-5 py-4 border-t border-gray-100 bg-gray-50/50">
                      {loadingUsers ? (
                        <div className="flex items-center justify-center py-4 text-gray-500">
                          <Loader2 className="w-5 h-5 animate-spin mr-2" />
                          <span className="text-sm">Fetching users...</span>
                        </div>
                      ) : usersInRole.length === 0 ? (
                        <p className="text-center text-gray-500 text-sm py-3 italic">
                          No users found for{" "}
                          <span className="font-medium text-gray-700">
                            {profileDisplay}
                          </span>
                          .
                        </p>
                      ) : (
                        <>
                          <div className="max-h-[340px] overflow-y-auto pr-2 custom-scrollbar">
                            <ul className="space-y-3">
                              {usersInRole.map((user) => (
                                <li
                                  key={user.userId}
                                  className="flex flex-col sm:flex-row justify-between items-center px-6 py-4 bg-white border border-gray-200 rounded-2xl shadow-sm hover:shadow-md transition-all"
                                >
                                  {/* 👤 User Info (Top aligned) */}
                                  <div className="flex flex-col items-center sm:items-start w-full sm:w-1/3 text-center sm:text-left self-start">
                                    <span className="font-sans text-lg font-semibold text-gray-800 tracking-tight">
                                      {user.userName}
                                    </span>
                                  </div>

                                  {/* 🔒 Access Controls + Update button only for Partial Access */}
                                  <div
                                    // MODIFIED: Adjust layout to accommodate wide Payroll/Dashboard card
                                    className={`${
                                      (activeTabName === "Payroll Setup" ||
                                        activeTabName === "Dashboard" ||
                                        activeTabName ===
                                          "Performance Management") &&
                                      selectedAccessLevel === "Partial Access"
                                        ? "flex flex-col justify-center sm:justify-end items-center sm:items-end w-full sm:w-2/3 mt-3 sm:mt-0"
                                        : "flex flex-wrap justify-center sm:justify-end items-center gap-4 w-full sm:w-2/3 mt-3 sm:mt-0"
                                    } gap-4`}
                                  >
                                    {renderUserAccess(user)}

                                    {selectedAccessLevel ===
                                      "Partial Access" && (
                                      <button
                                        onClick={() =>
                                          handleUpdateAccess(user.userId)
                                        }
                                        className="cursor-pointer px-4 py-2 text-sm bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg shadow-md 
        hover:from-indigo-700 hover:to-purple-700 transition duration-200 transform hover:scale-[1.03] active:scale-[0.97]"
                                      >
                                        Update
                                      </button>
                                    )}
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* 🔽 Single Update Button for Full or No Access */}
                          {(selectedAccessLevel === "Full Access" ||
                            selectedAccessLevel === "No Access") && (
                            <div className="flex justify-center mt-6">
                              <button
                                onClick={handleUpdateAllAccess}
                                className="cursor-pointer px-6 py-2 text-sm font-medium bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg shadow-md hover:from-indigo-700 hover:to-purple-700 transition duration-200 transform hover:scale-[1.03] active:scale-[0.97]"
                              >
                                Update All Users to &quot;{selectedAccessLevel}
                                &quot;
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
