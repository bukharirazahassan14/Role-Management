"use client";

import { useState, useEffect } from "react";
import MainLayout from "@/app/components/Dashboard";
import StaffDashboard from "@/app/components/StaffDashboard";
import HRDashboard from "@/app/components/HRDashboard";

export default function MainPage() {
  const [userRole, setUserRole] = useState(null);
  const [isFullAccess, setIsFullAccess] = useState(false);
  const [permissions, setPermissions] = useState({
    adminDashboard: false,
    userDashboard: false,
    hrDashboard: false,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Get Role
    const role = localStorage.getItem("userRole");
    setUserRole(role);

    // 2. Fetch and set permissions from userAccess
    const accessData = JSON.parse(localStorage.getItem("userAccess") || "{}");
    const formAccess = accessData.formAccess || [];
    const activeFormId = localStorage.getItem("activeForm");

    if (!activeFormId || formAccess.length === 0) {
      console.warn("⚠️ No form access data found.");
      setLoading(false);
      return;
    }

    const currentForm = formAccess.find(
      (f) => String(f.formId) === String(activeFormId)
    );

    if (currentForm) {
      if (currentForm.fullAccess) {
        setIsFullAccess(true);
        setPermissions({
          adminDashboard: true,
          userDashboard: true,
          hrDashboard: true,
        });
      } else if (currentForm.partialAccess?.enabled) {
        const perms = currentForm.partialAccess.permissions || {};
        setIsFullAccess(false);
        setPermissions({
          adminDashboard: perms.adminDashboard || false,
          userDashboard: perms.userDashboard || false,
          hrDashboard: perms.hrDashboard || false,
        });
      } else {
        setIsFullAccess(false);
        setPermissions({
          adminDashboard: false,
          userDashboard: false,
          hrDashboard: false,
        });
      }
    }
    setLoading(false);
  }, []);

  if (loading || userRole === null) return null; // Loading state

  // --- RENDERING LOGIC ---

  // 1. Handle Full Access Case
  if (isFullAccess) {
    // If fullAccess is true: Super Admin sees MainLayout, everyone else sees StaffDashboard
    return userRole === "Super Admin" ? <MainLayout /> : <StaffDashboard />;
  }

  // 2. Handle Partial Access Case (Dashboard Flags)
  if (permissions.adminDashboard) {
    return <MainLayout />;
  }

  if (permissions.userDashboard) {
    return <StaffDashboard />;
  }

  // Fallback for HR Dashboard or No Access
  if (permissions.hrDashboard) {
    // Assuming HR Dashboard also uses MainLayout or a specific view
    return <HRDashboard />;
  }

  // Final Fallback if no permissions are matched
  return (
    <div className="flex items-center justify-center h-screen">
      <p className="text-gray-500">⚠️ You do not have permission to view this dashboard.</p>
    </div>
  );
}