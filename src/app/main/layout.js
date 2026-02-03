"use client";

import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export default function MainLayout({ children }) {
  const pathname = usePathname();
  const [currentUserRole, setCurrentUserRole] = useState("");

  // ✅ Fetch role from localStorage when component mounts
  useEffect(() => {
    if (typeof window !== "undefined") {
      const role = localStorage.getItem("userRole");
      setCurrentUserRole(role);
    }
  }, []);

 
  const title = pathname.includes("/dashboard")
    ?"Team Dashboard"
    : pathname.includes("/users")
    ?  "User Profile"
    : pathname.includes("/userdashboard")
    ? "Dashboard"  
    : pathname.includes("/hrdashboard")
    ? "Dashboard"  
    : pathname.includes("/roles")
    ? "Roles"
    : pathname.includes("/weeklyevaluation")
    ? "Performance Evaluation"
    : pathname.includes("/WeeklyEvaluationViewEdit")
    ? "Evaluation Overview"
    : pathname.includes("/EvaluationPrograms")
    ? "Evaluation Programs"
     : pathname.includes("/UserAccessControl")
    ? "User Access Control"
     : pathname.includes("/setsalary")
    ? "Salary Configuration"
    : pathname.includes("/payrollsetupdetail")
    ? "Compensation Setup"
    : pathname.includes("/performancereports")
    ? "Team Performance Reports"
    : pathname.includes("/Assets")
    ? "Assets"
    : pathname.includes("/Payslip")
    ? "Payslips"
    : pathname.includes("/timesheet")
    ? "Time Sheet"
    : pathname.includes("/UserProfile")
    ? "Profile"
    : pathname.includes("/LeavePolicyList")
    ? "Leave Policy Configuration"
    : pathname.includes("/LeavePolicy")
    ? "Add Leave Policy"
    : pathname.includes("/EditLeavePolicy")
    ? "Edit Leave Policy"
    : "";

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* ✅ Sidebar rendered once */}
      <Sidebar />

      <main className="flex-1">
        <Header title={title} />
        <div className="px-6 pb-10">{children}</div>
      </main>
    </div>
  );
}
