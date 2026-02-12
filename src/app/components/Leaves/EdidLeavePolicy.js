"use client";
import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";

export default function EditLeavePolicy() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          Loading...
        </div>
      }
    >
      <EditLeavePolicyContent />
    </Suspense>
  );
}

function EditLeavePolicyContent() {
  const searchParams = useSearchParams();
  const policyId = searchParams.get("id");

  const [activeTab, setActiveTab] = useState(1);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [toastKey, setToastKey] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Primary Info (Locked/Disabled)
  const [policyName, setPolicyName] = useState("");
  const [code, setCode] = useState("");
  const [policyType, setPolicyType] = useState("paid");
  const [policyDescription, setPolicyDescription] = useState("");

  // Validity
  const [effectiveDate, setEffectiveDate] = useState("");
  const [expirationDate, setExpirationDate] = useState("");

  // Master Toggle for Entitlement Content
  const [isEntitlementEnabled, setIsEntitlementEnabled] = useState(true);

  // State for Form Logic
  const [entitlementCycle, setEntitlementCycle] = useState("yearly");
  const [allowHalfDay, setAllowHalfDay] = useState(false);
  const [allowShortLeave, setAllowShortLeave] = useState(false);

  // Reset Card States
  const [isResetEnabled, setIsResetEnabled] = useState(true);
  const [resetCycle, setResetCycle] = useState("yearly");
  const [resetDay, setResetDay] = useState("last day");
  const [resetMonth, setResetMonth] = useState("December");
  const [carryForwardUnused, setCarryForwardUnused] = useState(false);
  const [encashUnused, setEncashUnused] = useState(false);

  // Effective After State
  const [effectiveValue, setEffectiveValue] = useState(0);
  const [effectiveUnit, setEffectiveUnit] = useState("days");
  const [effectiveFrom, setEffectiveFrom] = useState("date of joining");

  // Experience Based Slabs State
  const [experienceSlabs, setExperienceSlabs] = useState([
    { id: 1, min: 0, max: 1, leaves: 12 },
  ]);

  // Grant Based States
  const [totalDaysGranted, setTotalDaysGranted] = useState(15);
  const [minTenure, setMinTenure] = useState(30);

  // Attendance Based States
  const [attendanceReward, setAttendanceReward] = useState(1);
  const [attendanceThreshold, setAttendanceThreshold] = useState(20);

  // Applicability State
  const [applyTo, setApplyTo] = useState("all");

  // Reference for Standard Allowance
  const [standardAllowance, setStandardAllowance] = useState(0);

  // 1️⃣ Fetch Existing Policy Data
  useEffect(() => {
    if (policyId) {
      const fetchPolicy = async () => {
        try {
          const res = await fetch(`/api/leave-policy/list`);
          const result = await res.json();
          if (result.success) {
            const policy = result.data.find(
              (p) => p._id === policyId || p._id?.$oid === policyId,
            );
            if (policy) {
              setPolicyName(policy.name || "");
              setCode(policy.code || "");
              setPolicyType(policy.type || "paid");
              setPolicyDescription(policy.description || "");

              const tabMap = {
                standard: 1,
                experience_based: 2,
                grant_based: 3,
                attendance_based: 4,
              };
              setActiveTab(tabMap[policy.calculationMethod] || 1);

              if (policy.calculationMethod === "standard") {
                setStandardAllowance(policy.rules?.standard?.allowance || 0);
                setEntitlementCycle(policy.rules?.standard?.cycle || "yearly");
              } else if (policy.calculationMethod === "experience_based") {
                setExperienceSlabs(
                  policy.rules?.experienceSlabs?.map((s, idx) => ({
                    id: idx,
                    min: s.minYears,
                    max: s.maxYears,
                    leaves: s.grantAmount,
                  })) || [],
                );
              } else if (policy.calculationMethod === "grant_based") {
                setTotalDaysGranted(policy.rules?.grant?.grantAmount || 0);
                setMinTenure(policy.rules?.grant?.minTenureToClaim || 0);
              } else if (policy.calculationMethod === "attendance_based") {
                setAttendanceReward(policy.rules?.attendance?.grantAmount || 0);
                setAttendanceThreshold(
                  policy.rules?.attendance?.threshold || 0,
                );
              }

              setEffectiveValue(policy.activation?.value || 0);
              setEffectiveUnit(policy.activation?.unit || "days");
              setEffectiveFrom(
                policy.activation?.from?.replace(/_/g, " ") ||
                  "date of joining",
              );
              setAllowHalfDay(!!policy.features?.allowHalfDay);
              setAllowShortLeave(!!policy.features?.allowShortLeave);
              setIsResetEnabled(!!policy.resetConfiguration?.isEnabled);
              setResetCycle(policy.resetConfiguration?.cycle || "yearly");
              setResetDay(policy.resetConfiguration?.resetDay || "last day");
              setResetMonth(
                policy.resetConfiguration?.resetMonth || "December",
              );
              setCarryForwardUnused(!!policy.resetConfiguration?.carryForward);
              setEncashUnused(!!policy.resetConfiguration?.encashment);
              setApplyTo(policy.applicability || "all");

              if (policy.effectiveDate) {
                const date = policy.effectiveDate.$date
                  ? new Date(policy.effectiveDate.$date)
                  : new Date(policy.effectiveDate);
                setEffectiveDate(date.toISOString().split("T")[0]);
              }
              if (policy.expirationDate) {
                const date = policy.expirationDate.$date
                  ? new Date(policy.expirationDate.$date)
                  : new Date(policy.expirationDate);
                setExpirationDate(date.toISOString().split("T")[0]);
              }
            }
          }
        } catch (err) {
          console.error("Fetch error:", err);
        }
      };
      fetchPolicy();
    }
  }, [policyId]);

  // Slab Helpers
  const addSlab = () => {
    const lastSlab = experienceSlabs[experienceSlabs.length - 1];
    const newMin = lastSlab ? parseInt(lastSlab.max) + 1 : 0;
    setExperienceSlabs([
      ...experienceSlabs,
      { id: Date.now(), min: newMin, max: newMin + 1, leaves: 0 },
    ]);
  };
  const removeSlab = (id) => {
    if (experienceSlabs.length > 1)
      setExperienceSlabs(experienceSlabs.filter((s) => s.id !== id));
  };
  const updateSlab = (id, field, value) => {
    setExperienceSlabs(
      experienceSlabs.map((s) => (s.id === id ? { ...s, [field]: value } : s)),
    );
  };

  // 2️⃣ Update Handler
  const handleUpdate = async () => {
    setIsLoading(true);
    try {
      const calculationMethodMap = {
        1: "standard",
        2: "experience_based",
        3: "grant_based",
        4: "attendance_based",
      };
      const calculationMethod = calculationMethodMap[activeTab];
      let rules = {};
      if (calculationMethod === "standard")
        rules.standard = {
          allowance: Number(standardAllowance),
          cycle: entitlementCycle,
        };
      if (calculationMethod === "experience_based")
        rules.experienceSlabs = experienceSlabs.map((s) => ({
          minYears: Number(s.min),
          maxYears: Number(s.max),
          grantAmount: Number(s.leaves),
        }));
      if (calculationMethod === "grant_based")
        rules.grant = {
          grantAmount: Number(totalDaysGranted),
          minTenureToClaim: Number(minTenure),
        };
      if (calculationMethod === "attendance_based")
        rules.attendance = {
          grantAmount: Number(attendanceReward),
          threshold: Number(attendanceThreshold),
        };

      const payload = {
        description: policyDescription,
        calculationMethod,
        activation: {
          value: Number(effectiveValue),
          unit: effectiveUnit,
          from: effectiveFrom.replace(/ /g, "_"),
        },
        rules,
        features: { allowHalfDay, allowShortLeave },
        resetConfiguration: {
          isEnabled: isResetEnabled,
          cycle: resetCycle,
          resetDay,
          resetMonth,
          carryForward: carryForwardUnused,
          encashment: encashUnused,
        },
        applicability: applyTo,
        effectiveDate,
        expirationDate: expirationDate || null,
      };

      const res = await fetch(`/api/leave-policy/update?id=${policyId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Update failed");
      setToastType("success");
      setToastMessage("Policy updated successfully");
      setToastKey((prev) => prev + 1);
      setShowToast(true);
    } catch (err) {
      setToastType("error");
      setToastMessage(err.message);
      setToastKey((prev) => prev + 1);
      setShowToast(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => setShowToast(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [showToast, toastKey]);

  return (
    <div className="flex w-full min-h-screen bg-[#FBFBFD] text-[#1C1C1E] font-sans relative selection:bg-indigo-100">
      {/* Toast */}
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

      {/* Sidebar (Locked) */}
      <div className="w-[420px] p-10 flex flex-col border-r border-gray-200/40 bg-white/60 backdrop-blur-2xl sticky top-0 h-screen overflow-y-auto z-20">
        <div className="mb-12">
          <h3 className="text-[12px] font-bold uppercase tracking-[0.25em] text-[#86868B] mb-8 px-2">
            Policy Method (Locked)
          </h3>
          <div className="space-y-4">
            {[
              {
                id: 1,
                label: "Standard Leaves",
                desc: "Fixed annual entitlement.",
              },
              {
                id: 2,
                label: "Experience Based Leaves",
                desc: "Entitlement increases with tenure.",
              },
              {
                id: 3,
                label: "Grant Based Leaves",
                desc: "Special leave granted for events.",
              },
              {
                id: 4,
                label: "Attendance Based Leaves",
                desc: "Earned leave based on days present.",
              },
            ].map((item) => (
              <button
                key={item.id}
                disabled
                className={`flex items-start w-full p-6 rounded-[28px] transition-all duration-400 ${activeTab === item.id ? "bg-white shadow-[0_12px_30px_rgba(0,0,0,0.03)] scale-[1.02]" : "opacity-40 grayscale"}`}
              >
                <div
                  className={`flex items-center justify-center min-w-[40px] h-[40px] rounded-[14px] text-[14px] font-bold ${activeTab === item.id ? "bg-[#5B51EF] text-white shadow-lg shadow-indigo-500/30" : "bg-gray-100/50 text-[#86868B]"}`}
                >
                  {item.id}
                </div>
                <div className="ml-5 flex flex-col text-left">
                  <span
                    className={`text-[15px] ${activeTab === item.id ? "font-bold text-[#1C1C1E]" : "font-semibold text-[#86868B]"}`}
                  >
                    {item.label}
                  </span>
                  {activeTab === item.id && (
                    <span className="text-[13px] mt-1 text-[#86868B]">
                      {item.desc}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="pt-20 px-20 pb-12">
          <h1 className="text-[44px] font-bold tracking-tight text-[#1C1C1E]">
            Edit Leave Policy<span className="text-[#5B51EF]">.</span>
          </h1>
        </div>

        <div className="px-20 space-y-10 max-w-[1000px] pb-24">
          {/* PRIMARY INFO - DISABLED */}
          <div className="bg-white rounded-[32px] p-10 shadow-[0_4px_24px_rgba(0,0,0,0.02)] border border-white/80">
            <div className="grid grid-cols-2 gap-10 mb-10">
              <div className="flex flex-col opacity-60">
                <label className="text-[12px] font-bold text-[#86868B] uppercase tracking-[0.15em] mb-4 ml-1">
                  Name (Locked)
                </label>
                <input
                  type="text"
                  value={policyName}
                  disabled
                  className="w-full h-14 px-6 rounded-[20px] bg-[#F5F5F7] border-none outline-none text-[15px] font-medium cursor-not-allowed"
                />
              </div>
              <div className="flex flex-col opacity-60">
                <label className="text-[12px] font-bold text-[#86868B] uppercase tracking-[0.15em] mb-4 ml-1">
                  Code (Locked)
                </label>
                <input
                  type="text"
                  value={code}
                  disabled
                  className="w-full h-14 px-6 rounded-[20px] bg-[#F5F5F7] border-none outline-none text-[15px] font-medium cursor-not-allowed"
                />
              </div>
            </div>
            <div className="flex flex-col mb-10 opacity-60">
              <label className="text-[12px] font-bold text-[#86868B] uppercase tracking-[0.15em] mb-4 ml-1">
                Type (Locked)
              </label>
              <select
                value={policyType}
                disabled
                className="w-full h-14 px-6 rounded-[20px] bg-[#F5F5F7] border-none outline-none text-[15px] font-medium appearance-none cursor-not-allowed"
              >
                <option value="paid">Paid</option>
                <option value="unpaid">Unpaid</option>
                <option value="on_duty">On Duty</option>
                <option value="restricted_holiday">Restricted Holiday</option>
              </select>
            </div>
            <div className="flex flex-col">
              <label className="text-[12px] font-bold text-[#86868B] uppercase tracking-[0.15em] mb-4 ml-1">
                Description
              </label>
              <textarea
                value={policyDescription}
                onChange={(e) => setPolicyDescription(e.target.value)}
                rows="4"
                className="w-full p-6 rounded-[20px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF]/40 outline-none text-[15px] font-medium resize-none transition-all"
              ></textarea>
            </div>
          </div>

          {/* SERVICE ACTIVATION */}
          <div className="p-10 bg-white rounded-[32px] shadow-[0_4px_24px_rgba(0,0,0,0.02)] border border-white/80">
            <h4 className="text-[17px] font-bold text-[#1C1C1E] mb-8">
              Service Activation
            </h4>
            <div className="flex items-center gap-5 flex-wrap">
              <input
                type="number"
                value={effectiveValue}
                onChange={(e) => setEffectiveValue(e.target.value)}
                className="w-24 h-14 px-5 rounded-[18px] bg-[#F5F5F7] text-center font-bold text-[#5B51EF] outline-none"
              />
              <select
                value={effectiveUnit}
                onChange={(e) => setEffectiveUnit(e.target.value)}
                className="h-14 px-6 rounded-[18px] bg-[#F5F5F7] font-semibold appearance-none outline-none cursor-pointer"
              >
                <option value="days">Days</option>
                <option value="months">Months</option>
                <option value="years">Years</option>
              </select>
              <span className="text-[15px] text-[#86868B] font-bold uppercase tracking-widest px-2">
                from
              </span>
              <select
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
                className="h-14 px-6 rounded-[18px] bg-indigo-50/50 text-[#5B51EF] font-bold appearance-none outline-none cursor-pointer"
              >
                <option value="date of joining">Date of Joining</option>
                <option value="date of confirmation">
                  Date of Confirmation
                </option>
              </select>
            </div>
          </div>

          {/* LEAVE ENTITLEMENT CARD */}
          <div className="p-10 bg-white rounded-[32px] shadow-[0_4px_24px_rgba(0,0,0,0.02)] border border-white/80">
            <div className="mb-10 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-[14px] bg-indigo-50 flex items-center justify-center text-[#5B51EF]">
                  {activeTab === 4 ? (
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2.5"
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                  ) : activeTab === 3 ? (
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2.5"
                        d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2.5"
                        d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                      />
                    </svg>
                  )}
                </div>
                <h4 className="text-[17px] font-bold text-[#1C1C1E]">
                  {activeTab === 4
                    ? "Attendance Accrual"
                    : activeTab === 3
                      ? "Grant Settings"
                      : activeTab === 2
                        ? "Experience Slabs"
                        : "Leave Entitlement"}
                </h4>
              </div>
              <div className="flex items-center gap-4 bg-[#F5F5F7] px-5 py-2.5 rounded-[18px]">
                <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#636366]">
                  Status
                </span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={isEntitlementEnabled}
                    onChange={() =>
                      setIsEntitlementEnabled(!isEntitlementEnabled)
                    }
                  />
                  <div className="w-11 h-6 bg-[#D1D1D6] rounded-full peer peer-checked:bg-[#5B51EF] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5"></div>
                </label>
              </div>
            </div>

            {isEntitlementEnabled && (
              <div className="animate-in slide-in-from-top-4 duration-500">
                {activeTab === 4 ? (
                  /* ATTENDANCE */
                  <div className="p-8 rounded-[28px] bg-[#F5F5F7] border border-gray-100/50">
                    <div className="flex flex-col gap-8">
                      <div className="flex items-center gap-5 flex-wrap">
                        <span className="text-[16px] font-semibold text-[#636366]">
                          Reward
                        </span>
                        <div className="flex items-center">
                          <input
                            type="number"
                            value={attendanceReward}
                            onChange={(e) =>
                              setAttendanceReward(e.target.value)
                            }
                            className="w-20 h-14 rounded-l-[18px] bg-white text-center font-bold text-[#5B51EF] outline-none"
                          />
                          <div className="h-14 px-4 flex items-center bg-white border-l border-gray-100 rounded-r-[18px] text-[13px] font-bold text-[#86868B] uppercase tracking-wider">
                            Day
                          </div>
                        </div>
                        <span className="text-[16px] font-semibold text-[#636366]">
                          for every
                        </span>
                        <div className="flex items-center">
                          <input
                            type="number"
                            value={attendanceThreshold}
                            onChange={(e) =>
                              setAttendanceThreshold(e.target.value)
                            }
                            className="w-20 h-14 rounded-l-[18px] bg-white text-center font-bold text-[#5B51EF] outline-none"
                          />
                          <div className="h-14 px-4 flex items-center bg-white border-l border-gray-100 rounded-r-[18px] text-[13px] font-bold text-[#86868B] uppercase tracking-wider">
                            Present
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : activeTab === 3 ? (
                  /* GRANT */
                  <div className="space-y-8">
                    <div className="flex flex-col">
                      <label className="text-[12px] font-bold text-[#86868B] mb-4">
                        Total Entitlement
                      </label>
                      <input
                        type="number"
                        value={totalDaysGranted}
                        onChange={(e) => setTotalDaysGranted(e.target.value)}
                        className="w-full h-14 px-6 rounded-[20px] bg-[#F5F5F7] outline-none font-bold"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[12px] font-bold text-[#86868B] mb-4">
                        Minimum Tenure (Days)
                      </label>
                      <input
                        type="number"
                        value={minTenure}
                        onChange={(e) => setMinTenure(e.target.value)}
                        className="w-full h-14 px-6 rounded-[20px] bg-[#F5F5F7] outline-none font-bold"
                      />
                    </div>
                  </div>
                ) : activeTab === 2 ? (
                  /* SLABS */
                  <div className="space-y-4 mb-8">
                    {experienceSlabs.map((slab) => (
                      <div
                        key={slab.id}
                        className="flex items-center gap-4 p-8 rounded-[28px] bg-[#F5F5F7] hover:bg-white hover:shadow-xl transition-all duration-300"
                      >
                        <div className="flex-1 grid grid-cols-3 gap-8">
                          <div className="flex flex-col gap-3">
                            <label className="text-[11px] font-bold text-[#86868B] uppercase">
                              Min (Yrs)
                            </label>
                            <input
                              type="number"
                              value={slab.min}
                              onChange={(e) =>
                                updateSlab(slab.id, "min", e.target.value)
                              }
                              className="w-full h-12 px-5 rounded-[14px] bg-white outline-none font-bold"
                            />
                          </div>
                          <div className="flex flex-col gap-3">
                            <label className="text-[11px] font-bold text-[#86868B] uppercase">
                              Max (Yrs)
                            </label>
                            <input
                              type="number"
                              value={slab.max}
                              onChange={(e) =>
                                updateSlab(slab.id, "max", e.target.value)
                              }
                              className="w-full h-12 px-5 rounded-[14px] bg-white outline-none font-bold"
                            />
                          </div>
                          <div className="flex flex-col gap-3">
                            <label className="text-[11px] font-bold text-[#86868B] uppercase">
                              Days
                            </label>
                            <input
                              type="number"
                              value={slab.leaves}
                              onChange={(e) =>
                                updateSlab(slab.id, "leaves", e.target.value)
                              }
                              className="w-full h-12 px-5 rounded-[14px] bg-white outline-none font-bold text-[#5B51EF]"
                            />
                          </div>
                        </div>
                        <button
                          onClick={() => removeSlab(slab.id)}
                          className="p-3 rounded-xl text-[#FF3B30] mt-8"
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
                              strokeWidth="2.5"
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={addSlab}
                      className="w-full py-5 rounded-[24px] border-2 border-dashed border-gray-200 text-[#86868B] font-bold"
                    >
                      + Add New Slab
                    </button>
                  </div>
                ) : (
                  /* STANDARD + SHORT LEAVES */
                  <div className="animate-in fade-in duration-300">
                    <div className="p-8 rounded-[28px] bg-[#F5F5F7] mb-10">
                      <div className="flex items-center gap-4 flex-wrap">
                        <span className="text-[16px] font-bold text-[#636366]">
                          Allowance of
                        </span>
                        <input
                          type="number"
                          value={standardAllowance}
                          onChange={(e) => setStandardAllowance(e.target.value)}
                          className="w-24 h-12 text-center rounded-[16px] bg-white font-bold text-[#5B51EF] outline-none shadow-sm"
                        />
                        <span className="text-[16px] font-bold text-[#636366]">
                          days granted
                        </span>
                        <select
                          value={entitlementCycle}
                          onChange={(e) => setEntitlementCycle(e.target.value)}
                          className="h-12 px-6 rounded-[16px] bg-white font-bold text-[#1C1C1E] outline-none shadow-sm"
                        >
                          <option value="yearly">Yearly</option>
                          <option value="monthly">Monthly</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-8 pt-8 border-t border-gray-100">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-[15px] font-bold">
                            Half-Day Requests
                          </h4>
                          <p className="text-[13px] text-[#86868B] mt-1">
                            Allow employees to book 0.5 unit morning or
                            afternoon
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={allowHalfDay}
                            onChange={() => setAllowHalfDay(!allowHalfDay)}
                          />
                          <div className="w-12 h-6 bg-[#D1D1D6] rounded-full peer peer-checked:bg-emerald-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-6"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-[15px] font-bold">
                            Short Leaves
                          </h4>
                          <p className="text-[13px] text-[#86868B] mt-1">
                            Enable hourly-based time off for quick appointments
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={allowShortLeave}
                            onChange={() =>
                              setAllowShortLeave(!allowShortLeave)
                            }
                          />
                          <div className="w-12 h-6 bg-[#D1D1D6] rounded-full peer peer-checked:bg-emerald-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-6"></div>
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RESET & ROLLOVER CARD */}
          <div className="p-10 bg-white rounded-[32px] shadow-[0_4px_24px_rgba(0,0,0,0.02)] border border-white/80">
            <div className="flex items-start gap-5 mb-4">
              <input
                type="checkbox"
                checked={isResetEnabled}
                onChange={() => setIsResetEnabled(!isResetEnabled)}
                className="mt-1 w-6 h-6 rounded-lg border-gray-300 text-[#5B51EF] cursor-pointer"
              />
              <div>
                <h4 className="text-[17px] font-bold text-[#1C1C1E]">
                  Reset & Rollover
                </h4>
                <p className="text-[14px] text-[#636366] font-medium leading-relaxed mt-1">
                  Configure unused balance logic.
                </p>
              </div>
            </div>
            {isResetEnabled && (
              <div className="mt-8 space-y-6">
                <div className="flex items-center gap-4 p-5 rounded-[22px] bg-[#F5F5F7]">
                  <span className="text-[14px] font-bold text-[#636366] uppercase ml-2">
                    Reset
                  </span>
                  <select
                    value={resetCycle}
                    onChange={(e) => setResetCycle(e.target.value)}
                    className="h-11 px-5 rounded-[14px] bg-white font-bold text-[14px] outline-none"
                  >
                    <option value="yearly">Yearly</option>
                    <option value="monthly">Monthly</option>
                    <option value="one time">One Time</option>
                  </select>
                  <span className="text-[14px] font-bold text-[#636366] uppercase">
                    on the
                  </span>
                  <select
                    value={resetDay}
                    onChange={(e) => setResetDay(e.target.value)}
                    className="h-11 px-5 rounded-[14px] bg-white font-bold text-[14px] outline-none"
                  >
                    <option value="last day">Last Day</option>
                    <option value="first day">First Day</option>
                  </select>
                  {resetCycle !== "monthly" && (
                    <div className="flex items-center gap-4">
                      <span className="text-[14px] font-bold text-[#636366] uppercase">
                        of
                      </span>
                      <select
                        value={resetMonth}
                        onChange={(e) => setResetMonth(e.target.value)}
                        className="h-11 px-5 rounded-[14px] bg-white font-bold text-[14px] outline-none"
                      >
                        <option value="December">December</option>
                        <option value="January">January</option>
                      </select>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div
                    onClick={() => setCarryForwardUnused(!carryForwardUnused)}
                    className={`flex items-center gap-4 p-6 rounded-[24px] border cursor-pointer ${carryForwardUnused ? "bg-indigo-50 border-indigo-200" : "bg-[#FBFBFD] border-gray-100"}`}
                  >
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center border ${carryForwardUnused ? "bg-[#5B51EF] border-[#5B51EF]" : "bg-white border-gray-300"}`}
                    >
                      {carryForwardUnused && (
                        <svg
                          className="w-4 h-4 text-white"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="4"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                    </div>
                    <span className="text-[15px] font-bold text-[#1C1C1E]">
                      Carry Forward Unused
                    </span>
                  </div>
                  <div
                    onClick={() => setEncashUnused(!encashUnused)}
                    className={`flex items-center gap-4 p-6 rounded-[24px] border cursor-pointer ${encashUnused ? "bg-indigo-50 border-indigo-200" : "bg-[#FBFBFD] border-gray-100"}`}
                  >
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center border ${encashUnused ? "bg-[#5B51EF] border-[#5B51EF]" : "bg-white border-gray-300"}`}
                    >
                      {encashUnused && (
                        <svg
                          className="w-4 h-4 text-white"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="4"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                    </div>
                    <span className="text-[15px] font-bold text-[#1C1C1E]">
                      Encashment Option
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* POLICY VALIDITY (RESTORED) */}
          <div className="bg-white rounded-[32px] p-10 shadow-[0_4px_24px_rgba(0,0,0,0.02)] border border-white/80">
            <h4 className="text-[17px] font-bold text-[#1C1C1E] mb-8">
              Validity Timeline
            </h4>
            <div className="grid grid-cols-2 gap-10">
              <div className="flex flex-col">
                <label className="text-[12px] font-bold text-[#86868B] uppercase tracking-[0.15em] mb-4 ml-1">
                  Effective Date
                </label>
                <input
                  type="date"
                  disabled={true} // 🔥 Explicitly set to true
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                  className="w-full h-14 px-6 rounded-[20px] bg-[#F5F5F7] border-none outline-none font-bold text-[15px] text-[#1C1C1E] opacity-60 cursor-not-allowed"
                />
              </div>

              <div className="flex flex-col">
                <label className="text-[12px] font-bold text-[#86868B] uppercase tracking-[0.15em] mb-4 ml-1">
                  Expiration Date
                </label>
                <input
                  type="date"
                  disabled={true} // 🔥 Explicitly set to true
                  value={expirationDate}
                  onChange={(e) => setExpirationDate(e.target.value)}
                  className="w-full h-14 px-6 rounded-[20px] bg-[#F5F5F7] border-none outline-none font-bold text-[15px] text-[#1C1C1E] opacity-60 cursor-not-allowed"
                />
              </div>
            </div>
          </div>
          {/* Action Button */}
          <div className="flex items-center gap-6 pt-12">
            <button
              onClick={handleUpdate}
              disabled={isLoading}
              className="px-14 py-5 bg-[#5B51EF] text-white text-[14px] font-bold rounded-[24px] shadow-2xl hover:-translate-y-1.5 transition-all uppercase tracking-widest"
            >
              {isLoading ? "Updating..." : "Update Policy"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
