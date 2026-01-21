"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  User,
  ShieldCheck,
  Briefcase,
  ClipboardCheck,
  ChevronLeft,
  ChevronRight,
  Wallet,
  Package,
  ChevronUp,
  ChevronDown,
  Clock,
  CalendarDays,
  FileText,
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();

  const [isCollapsed, setIsCollapsed] = useState(true);
  const [forms, setForms] = useState([]);
  const [currentUserRole, setCurrentUserRole] = useState("");
  const [userID, setUserID] = useState("");

  // Submenu Open States
  const [openDashboard, setOpenDashboard] = useState(false);
  const [openPerformance, setOpenPerformance] = useState(false);
  const [openPayroll, setOpenPayroll] = useState(false);
  const [openAttendance, setOpenAttendance] = useState(false);
  const [openLeave, setOpenLeave] = useState(false);

  // ✅ State for HR Panel Subcategories
  const [openHRSubmenu, setOpenHRSubmenu] = useState(false);

  const [showAssetsManagement, setShowAssetsManagement] = useState(false);

  // ✅ PERMISSIONS STATES
  const [dashboardPermissions, setDashboardPermissions] = useState({
    admin: false,
    hr: false,
    employee: false,
    showMenuIcon: false,
  });

  const [performanceButtonPermissions, setPerformanceButtonPermissions] =
    useState({
      evaluation: false,
      goal: false,
      report: false,
      showMenuIcon: false,
    });

  const [payrollButtonPermissions, setPayrollButtonPermissions] = useState({
    setSalary: false,
    viewSalary: false,
    showMenuIcon: false,
  });

  const [attendancePermissions, setAttendancePermissions] = useState({
    timeSheet: false,
    showMenuIcon: false,
  });

  // ✅ Leave Permissions
  const [leavePermissions, setLeavePermissions] = useState({
    leaves: false,
    showMenuIcon: false,
  });

  const [activeItem, setActiveItem] = useState(
    typeof window !== "undefined" ? localStorage.getItem("activeForm") : null
  );

  useEffect(() => {
    if (!pathname) return;

    if (pathname.startsWith("/main/hrdashboard")) {
      setOpenDashboard(true);
      setOpenHRSubmenu(true);
      setActiveItem("hrdashboard");
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const role = localStorage.getItem("userRole");
      const loginID = localStorage.getItem("loginID");
      setUserID(loginID);
      setCurrentUserRole(role);
    }
  }, []);

  // Fetch forms and access control
  useEffect(() => {
    async function fetchForms() {
      try {
        const res = await fetch("/api/UserAccessControl", {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Failed to fetch forms");
        const data = await res.json();
        setForms(data);

        const accessData = JSON.parse(
          localStorage.getItem("userAccess") || "{}"
        );
        const formAccess = accessData.formAccess || [];

        // DASHBOARD PERMISSIONS
        const dashboardForm = data.find((f) => f.name === "Dashboard");
        if (dashboardForm) {
          const access = formAccess.find(
            (fa) => String(fa.formId) === String(dashboardForm._id)
          );
          if (access) {
            if (access.fullAccess) {
              setDashboardPermissions({
                admin: true,
                hr: true,
                employee: true,
                showMenuIcon: true,
              });
            } else {
              const perms = access.partialAccess?.permissions || {};
              setDashboardPermissions({
                admin: perms.adminDashboard || false,
                hr: perms.hrDashboard || false,
                employee: perms.userDashboard || false,
                showMenuIcon:
                  access.partialAccess?.enabled &&
                  (perms.adminDashboard ||
                    perms.hrDashboard ||
                    perms.userDashboard),
              });
            }
          }
        }

        // ASSETS MANAGEMENT PERMISSIONS
        const assetsForm = data.find((f) => f.name === "Assets Management");
        if (assetsForm) {
          const access = formAccess.find(
            (fa) => String(fa.formId) === String(assetsForm._id)
          );
          if (access) {
            let shouldShow = false;
            if (access.fullAccess) {
              shouldShow = true;
            } else if (access.partialAccess?.enabled) {
              const perms = access.partialAccess.permissions || {};
              const relevantPerms = [
                perms.view,
                perms.edit,
                perms.add,
                perms.delete,
              ];
              shouldShow = relevantPerms.every(Boolean);
            }
            setShowAssetsManagement(shouldShow);
          }
        }

        // PERFORMANCE PERMISSIONS
        const performanceForm = data.find(
          (f) => f.name === "Performance Management"
        );
        if (performanceForm) {
          const access = formAccess.find(
            (fa) => String(fa.formId) === String(performanceForm._id)
          );
          if (access) {
            if (access.fullAccess) {
              setPerformanceButtonPermissions({
                evaluation: true,
                goal: true,
                report: true,
                showMenuIcon: true,
              });
            } else {
              const perms = access.partialAccess?.permissions || {};
              const hasAny = perms.view || perms.applyGAP || perms.applyRPT;
              setPerformanceButtonPermissions({
                evaluation: perms.view || false,
                goal: perms.applyGAP || false,
                report: perms.applyRPT || false,
                showMenuIcon: access.partialAccess?.enabled && hasAny,
              });
            }
          }
        }

        // PAYROLL PERMISSIONS
        const payrollForm = data.find((f) => f.name === "Payroll Setup");
        if (payrollForm) {
          const access = formAccess.find(
            (fa) => String(fa.formId) === String(payrollForm._id)
          );
          if (access) {
            if (access.fullAccess) {
              setPayrollButtonPermissions({
                setSalary: true,
                viewSalary: true,
                showMenuIcon: true,
              });
            } else {
              const perms = access.partialAccess?.permissions || {};
              setPayrollButtonPermissions({
                setSalary: perms.setSalary || false,
                viewSalary: perms.payslipHistory || false,
                showMenuIcon:
                  access.partialAccess?.enabled &&
                  (perms.setSalary || perms.payslipHistory),
              });
            }
          }
        }

        const attendanceForm = data.find(
          (f) => f.name === "Attendance Management"
        );
        if (attendanceForm) {
          const access = formAccess.find(
            (fa) => String(fa.formId) === String(attendanceForm._id)
          );
          if (access) {
            setAttendancePermissions({
              timeSheet: access.fullAccess || access.partialAccess?.enabled,
              showMenuIcon: access.fullAccess || access.partialAccess?.enabled,
            });
          }
        }

        // LEAVE MANAGEMENT PERMISSIONS
        const leaveForm = data.find((f) => f.name === "Leave Management");
        if (leaveForm) {
          const access = formAccess.find(
            (fa) => String(fa.formId) === String(leaveForm._id)
          );
          if (access) {
            setLeavePermissions({
              leaves: access.fullAccess || access.partialAccess?.enabled,
              showMenuIcon: access.fullAccess || access.partialAccess?.enabled,
            });
          }
        }
      } catch (error) {
        console.error("❌ Error loading forms:", error);
      }
    }
    fetchForms();
  }, []);

  const handleItemClick = (item, subPath = null) => {
    const path = subPath ? `/main/${subPath}` : item.href;
    setActiveItem(subPath || item._id);
    localStorage.setItem("activeForm", item._id);

    if (item.name === "Dashboard" && !subPath) {
      if (isCollapsed) {
        if (dashboardPermissions.admin) router.replace("/main/dashboard");
        else if (dashboardPermissions.hr) router.replace("/main/hrdashboard");
        else if (dashboardPermissions.employee)
          router.replace("/main/userdashboard");
        return;
      }
      setOpenDashboard(!openDashboard);
      return;
    }

    if (item.name === "Payroll Setup" && !subPath) {
      if (isCollapsed) {
        router.replace("/main/setsalary");
        return;
      }
      setOpenPayroll(!openPayroll);
      return;
    }

    if (item.name === "Performance Management" && !subPath) {
      if (isCollapsed) {
        router.replace("/main/weeklyevaluation");
        return;
      }
      setOpenPerformance(!openPerformance);
      return;
    }

    if (item.name === "Attendance Management" && !subPath) {
      if (isCollapsed) {
        router.replace("/main/timesheet");
        return;
      }
      setOpenAttendance(!openAttendance);
      return;
    }

    if (item.name === "Leave Management" && !subPath) {
      if (isCollapsed) {
        router.replace("/main/Leaves");
        return;
      }
      setOpenLeave(!openLeave);
      return;
    }

    router.replace(path);
  };

  const navItems = useMemo(() => {
    if (forms.length === 0) return [];
    const accessData = JSON.parse(localStorage.getItem("userAccess") || "{}");
    const formAccess = accessData.formAccess || [];

    return forms
      .filter((form) => {
        const access = formAccess.find(
          (a) => String(a.formId) === String(form._id)
        );
        if (!access || access.noAccess) return false;
        if (access.fullAccess) return true;

        if (form.name === "Dashboard") return dashboardPermissions.showMenuIcon;
        if (form.name === "Performance Management")
          return performanceButtonPermissions.showMenuIcon;
        if (form.name === "Payroll Setup")
          return payrollButtonPermissions.showMenuIcon;
        if (form.name === "Assets Management") return showAssetsManagement;
        if (form.name === "Attendance Management")
          return attendancePermissions.showMenuIcon;
        if (form.name === "Leave Management")
          return leavePermissions.showMenuIcon;
        return true;
      })
      .map((f) => {
        let path = f.name.toLowerCase().replace(/\s+/g, "");
        if (f.name === "Performance Management") path = "weeklyevaluation";
        if (f.name === "Assets Management") path = "Assets";
        if (f.name === "Attendance Management") path = "timesheet";
        if (f.name === "Leave Management") path = "Leaves";
        if (
          f.name === "Users" &&
          !["Super Admin", "Admin", "HR", "Manager"].includes(currentUserRole)
        ) {
          path = `UserProfile?userID=${userID}`;
        }

        return {
          _id: f._id,
          name: f.name,
          href: `/main/${path}`,
          submenu: [
            "Dashboard",
            "Performance Management",
            "Payroll Setup",
            "Attendance Management",
            "Leave Management",
          ].includes(f.name),
          icon:
            f.name === "Dashboard"
              ? LayoutDashboard
              : f.name === "Roles"
              ? Briefcase
              : f.name === "Users"
              ? Users
              : f.name === "Payroll Setup"
              ? Wallet
              : f.name === "Attendance Management"
              ? Clock
              : f.name === "Assets Management"
              ? Package
              : f.name === "Leave Management"
              ? FileText
              : ClipboardCheck,
        };
      });
  }, [
    forms,
    userID,
    currentUserRole,
    dashboardPermissions,
    performanceButtonPermissions,
    payrollButtonPermissions,
    attendancePermissions,
    leavePermissions,
    showAssetsManagement,
  ]);

  const sidebarWidth = isCollapsed ? "w-17" : "w-68";
  const ToggleIcon = isCollapsed ? ChevronRight : ChevronLeft;

  return (
    <aside
      className={`${sidebarWidth} px-3 bg-gradient-to-b from-gray-950 to-indigo-800 text-white flex flex-col py-6 space-y-4 shadow-xl h-screen sticky top-0 z-20 rounded-r-2xl transition-all duration-300 ease-in-out`}
    >
      <div
        className={`flex ${
          isCollapsed ? "justify-center" : "justify-end"
        } mb-4`}
      >
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1.5 rounded-full text-indigo-300 bg-gray-900/50 hover:text-white hover:bg-indigo-600 border border-transparent hover:border-white/20 transition duration-300"
        >
          <ToggleIcon size={20} />
        </button>
      </div>

      <nav className="flex flex-col space-y-1">
        {navItems.map((item) => {
          const isActive = activeItem === item._id || pathname === item.href;
          const Icon = item.icon;
          const showArrow = !isCollapsed && item.submenu;

          return (
            <div key={item.name} className="w-full">
              <div className="relative group w-full">
                <button
                  onClick={() => handleItemClick(item)}
                  className={`w-full flex items-center ${
                    isCollapsed
                      ? "justify-center p-2.5"
                      : "justify-between px-2.5 py-1.5"
                  } rounded-xl font-medium text-sm transition-all ${
                    isActive
                      ? "bg-indigo-600 text-white shadow-lg"
                      : "text-gray-200 hover:bg-indigo-700/40 hover:text-white"
                  }`}
                >
                  <div
                    className={`flex items-center ${
                      isCollapsed ? "justify-center" : "space-x-2"
                    }`}
                  >
                    <Icon size={isCollapsed ? 28 : 18} />
                    {!isCollapsed && (
                      <span className="truncate">
                        {item.name === "Users"
                          ? ["Admin", "HR", "Super Admin"].includes(
                              currentUserRole
                            )
                            ? "User Management"
                            : "My Profile"
                          : item.name}
                      </span>
                    )}
                  </div>

                  {showArrow && (
                    <span>
                      {item.name === "Dashboard" &&
                        (openDashboard ? (
                          <ChevronUp size={18} />
                        ) : (
                          <ChevronDown size={18} />
                        ))}
                      {item.name === "Performance Management" &&
                        (openPerformance ? (
                          <ChevronUp size={18} />
                        ) : (
                          <ChevronDown size={18} />
                        ))}
                      {item.name === "Payroll Setup" &&
                        (openPayroll ? (
                          <ChevronUp size={18} />
                        ) : (
                          <ChevronDown size={18} />
                        ))}
                      {item.name === "Attendance Management" &&
                        (openAttendance ? (
                          <ChevronUp size={18} />
                        ) : (
                          <ChevronDown size={18} />
                        ))}
                      {item.name === "Leave Management" &&
                        (openLeave ? (
                          <ChevronUp size={18} />
                        ) : (
                          <ChevronDown size={18} />
                        ))}
                    </span>
                  )}
                </button>
              </div>

              {/* DASHBOARD SUBMENU */}
              {item.name === "Dashboard" && openDashboard && !isCollapsed && (
                <div className="ml-7 mt-3 space-y-2 border-l-2 border-white/20 pl-4">
                  <button
                    onClick={() => setOpenDashboard(!openDashboard)}
                    className="w-full text-left text-[11px] font-black text-white/90 uppercase tracking-[2.5px] mb-3 px-2 flex items-center gap-2 hover:text-indigo-300 transition-colors group/hrm"
                  >
                    <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full group-hover/hrm:scale-125 transition-transform"></div>
                    HRM SYSTEM
                  </button>
                  {dashboardPermissions.admin && (
                    <button
                      onClick={() => handleItemClick(item, "dashboard")}
                      className={`w-full flex items-center text-left text-[13px] font-semibold px-4 py-2.5 rounded-xl transition-all ${
                        activeItem === "dashboard"
                          ? "bg-indigo-600 text-white shadow-md"
                          : "text-gray-300 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <ShieldCheck
                        size={18}
                        className={
                          activeItem === "dashboard"
                            ? "text-white"
                            : "text-indigo-400"
                        }
                      />
                      <span className="ml-3">Admin Panel</span>
                    </button>
                  )}
                  {dashboardPermissions.hr && (
                    <div className="space-y-1">
                      <button
                        onClick={() => {
                          setOpenHRSubmenu(!openHRSubmenu);
                          handleItemClick(item, "hrdashboard");
                        }}
                        className={`w-full flex items-center justify-between text-left text-[13px] font-semibold px-4 py-2.5 rounded-xl transition-all ${
                          activeItem === "hrdashboard"
                            ? "bg-indigo-600 text-white shadow-md"
                            : "text-gray-300 hover:text-white hover:bg-white/10"
                        }`}
                      >
                        <div className="flex items-center">
                          <Users
                            size={18}
                            className={
                              activeItem === "hrdashboard"
                                ? "text-white"
                                : "text-indigo-400"
                            }
                          />
                          <span className="ml-3">HR Panel</span>
                        </div>
                        {openHRSubmenu ? (
                          <ChevronUp size={14} />
                        ) : (
                          <ChevronDown size={14} />
                        )}
                      </button>
                      {openHRSubmenu && (
                        <div className="ml-6 space-y-1 border-l border-white/10 pl-4 py-1">
                          <button
                            onClick={() => handleItemClick(item, "hrdashboard")}
                            className={`w-full flex items-center text-[12px] py-1.5 rounded-lg transition-all ${
                              pathname.startsWith("/main/hrdashboard")
                                ? "bg-indigo-600 text-white font-semibold shadow-md"
                                : "text-gray-400 hover:text-white hover:bg-white/10"
                            }`}
                          >
                            <Clock size={14} className="mr-2" /> Attendance
                          </button>
                          <button
                            onClick={() => handleItemClick(item, "hrdashboard")}
                            className="w-full flex items-center text-[12px] py-1.5 text-gray-400 hover:text-white transition-colors"
                          >
                            <CalendarDays size={14} className="mr-2" /> Leave
                          </button>
                          <button
                            onClick={() => handleItemClick(item, "hrdashboard")}
                            className="w-full flex items-center text-[12px] py-1.5 text-gray-400 hover:text-white transition-colors"
                          >
                            <Wallet size={14} className="mr-2" /> Payroll
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                  {dashboardPermissions.employee && (
                    <button
                      onClick={() => handleItemClick(item, "userdashboard")}
                      className={`w-full flex items-center text-left text-[13px] font-semibold px-4 py-2.5 rounded-xl transition-all ${
                        activeItem === "userdashboard"
                          ? "bg-indigo-600 text-white shadow-md"
                          : "text-gray-300 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <User
                        size={18}
                        className={
                          activeItem === "userdashboard"
                            ? "text-white"
                            : "text-indigo-400"
                        }
                      />
                      <span className="ml-3">Employee Panel</span>
                    </button>
                  )}
                </div>
              )}

              {/* PERFORMANCE SUBMENU */}
              {item.name === "Performance Management" &&
                openPerformance &&
                !isCollapsed && (
                  <div className="ml-7 mt-2 space-y-2 border-l border-white/20 pl-4">
                    {performanceButtonPermissions.evaluation && (
                      <button
                        onClick={() =>
                          handleItemClick(item, "weeklyevaluation")
                        }
                        className={`w-full flex items-center text-left text-sm px-3 py-2 rounded-lg ${
                          activeItem === "weeklyevaluation"
                            ? "bg-indigo-600 text-white"
                            : "text-gray-300 hover:text-white hover:bg-indigo-600/30"
                        }`}
                      >
                        <div className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse"></div>
                        <span className="ml-2">Performance Evaluation</span>
                      </button>
                    )}
                    {performanceButtonPermissions.goal && (
                      <button
                        onClick={() =>
                          handleItemClick(item, "EvaluationPrograms")
                        }
                        className={`w-full flex items-center text-left text-sm px-3 py-2 rounded-lg ${
                          activeItem === "EvaluationPrograms"
                            ? "bg-indigo-600 text-white"
                            : "text-gray-300 hover:text-white hover:bg-indigo-600/30"
                        }`}
                      >
                        <div className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse"></div>
                        <span className="ml-2">Goal Setting</span>
                      </button>
                    )}
                    {performanceButtonPermissions.report && (
                      <button
                        onClick={() =>
                          handleItemClick(item, "performancereports")
                        }
                        className={`w-full flex items-center text-left text-sm px-3 py-2 rounded-lg ${
                          activeItem === "performancereports"
                            ? "bg-indigo-600 text-white"
                            : "text-gray-300 hover:text-white hover:bg-indigo-600/30"
                        }`}
                      >
                        <div className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse"></div>
                        <span className="ml-2">Report</span>
                      </button>
                    )}
                  </div>
                )}

              {/* PAYROLL SUBMENU */}
              {item.name === "Payroll Setup" && openPayroll && !isCollapsed && (
                <div className="ml-7 mt-2 space-y-2 border-l border-white/20 pl-4">
                  {payrollButtonPermissions.setSalary && (
                    <button
                      onClick={() => handleItemClick(item, "setsalary")}
                      className={`w-full flex items-center text-left text-sm px-3 py-2 rounded-lg ${
                        activeItem === "setsalary"
                          ? "bg-indigo-600 text-white"
                          : "text-gray-300 hover:text-white hover:bg-indigo-600/30"
                      }`}
                    >
                      <div className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse"></div>
                      <span className="ml-2">Salary Setup</span>
                    </button>
                  )}
                  {payrollButtonPermissions.viewSalary && (
                    <button
                      onClick={() => handleItemClick(item, "Payslip")}
                      className={`w-full flex items-center text-left text-sm px-3 py-2 rounded-lg ${
                        activeItem === "Payslip"
                          ? "bg-indigo-600 text-white"
                          : "text-gray-300 hover:text-white hover:bg-indigo-600/30"
                      }`}
                    >
                      <div className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse"></div>
                      <span className="ml-2">Payslips</span>
                    </button>
                  )}
                </div>
              )}

              {/* ATTENDANCE SUBMENU */}
              {item.name === "Attendance Management" &&
                openAttendance &&
                !isCollapsed && (
                  <div className="ml-7 mt-2 space-y-2 border-l border-white/20 pl-4">
                    {attendancePermissions.timeSheet && (
                      <button
                        onClick={() => handleItemClick(item, "timesheet")}
                        className={`w-full flex items-center text-left text-sm px-3 py-2 rounded-lg ${
                          activeItem === "timesheet"
                            ? "bg-indigo-600 text-white"
                            : "text-gray-300 hover:text-white hover:bg-indigo-600/30"
                        }`}
                      >
                        <div className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse"></div>
                        <span className="ml-2">Time Sheet</span>
                      </button>
                    )}
                  </div>
                )}

              {/* ✅ LEAVE MANAGEMENT SUBMENU */}
              {item.name === "Leave Management" &&
                openLeave &&
                !isCollapsed && (
                  <div className="ml-7 mt-2 space-y-2 border-l border-white/20 pl-4">
                    {leavePermissions.leaves && (
                      <>
                        <button
                          onClick={() => handleItemClick(item, "Leaves")}
                          className={`w-full flex items-center text-left text-sm px-3 py-2 rounded-lg ${
                            activeItem === "Leaves"
                              ? "bg-indigo-600 text-white"
                              : "text-gray-300 hover:text-white hover:bg-indigo-600/30"
                          }`}
                        >
                          <div className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse"></div>
                          <span className="ml-2">Leaves</span>
                        </button>

                        {/* ✅ Sub-menu for Leave Policy */}
                        <button
                          onClick={() => handleItemClick(item, "LeavePolicy")}
                          className={`w-full flex items-center text-left text-sm px-3 py-2 rounded-lg ${
                            activeItem === "LeavePolicy"
                              ? "bg-indigo-600 text-white"
                              : "text-gray-300 hover:text-white hover:bg-indigo-600/30"
                          }`}
                        >
                          <div className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse"></div>
                          <span className="ml-2">Leave Policy</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
