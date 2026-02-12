"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LeavePolicy() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(1); // Default to Attendance Based for review
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [toastKey, setToastKey] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Primary Info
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
    { id: 2, min: 2, max: 3, leaves: 15 },
    { id: 3, min: 5, max: 6, leaves: 22 },
  ]);

  // Grant Based States
  const [totalDaysGranted, setTotalDaysGranted] = useState(15);
  const [minTenure, setMinTenure] = useState(30);

  // Attendance Based States
  const [attendanceReward, setAttendanceReward] = useState(1);
  const [attendanceThreshold, setAttendanceThreshold] = useState(20);

  // Applicability State
  const [applyTo, setApplyTo] = useState("all");

  const menuItems = [
    {
      id: 1,
      label: "Standard Leaves",
      desc: "Fixed annual entitlement.",
      headerDesc:
        "A simple policy with a fixed amount of leaves, such as 12 days per year",
    },
    {
      id: 2,
      label: "Experience Based Leaves",
      desc: "Entitlement increases with tenure.",
      headerDesc:
        "An advanced policy where leave days increase based on the employee's years of service",
    },
    {
      id: 3,
      label: "Grant Based Leaves",
      desc: "Special leave granted for events.",
      headerDesc:
        "A policy that credits special leave to specific employees based on a request",
    },
    {
      id: 4,
      label: "Attendance Based Leaves",
      desc: "Earned leave based on days present.",
      headerDesc:
        "A policy that credits leave to employees based on their worked hours or days",
    },
  ];

  const currentItem = menuItems.find((item) => item.id === activeTab);

  const addSlab = () => {
    const lastSlab = experienceSlabs[experienceSlabs.length - 1];
    const newMin = lastSlab ? parseInt(lastSlab.max) + 1 : 0;
    setExperienceSlabs([
      ...experienceSlabs,
      { id: Date.now(), min: newMin, max: newMin + 1, leaves: 0 },
    ]);
  };

  const removeSlab = (id) => {
    if (experienceSlabs.length > 1) {
      setExperienceSlabs(experienceSlabs.filter((slab) => slab.id !== id));
    }
  };

  const updateSlab = (id, field, value) => {
    setExperienceSlabs(
      experienceSlabs.map((slab) =>
        slab.id === id ? { ...slab, [field]: value } : slab,
      ),
    );
  };

  const handleSave = async () => {
    setIsLoading(true);

    try {
      // 🔁 Map tab → calculation method
      const calculationMethodMap = {
        1: "standard",
        2: "experience_based",
        3: "grant_based",
        4: "attendance_based",
      };

      const calculationMethod = calculationMethodMap[activeTab];

      // 🧠 Build rules dynamically
      let rules = {};

      if (calculationMethod === "standard") {
        rules.standard = {
          allowance: Number(
            document.querySelector("input[placeholder='0']")?.value || 0,
          ),
          cycle: entitlementCycle,
        };
      }

      if (calculationMethod === "experience_based") {
        rules.experienceSlabs = experienceSlabs.map((slab) => ({
          minYears: Number(slab.min),
          maxYears: Number(slab.max),
          grantAmount: Number(slab.leaves),
        }));
      }

      if (calculationMethod === "grant_based") {
        rules.grant = {
          grantAmount: Number(totalDaysGranted),
          minTenureToClaim: Number(minTenure),
        };
      }

      if (calculationMethod === "attendance_based") {
        rules.attendance = {
          grantAmount: Number(attendanceReward),
          threshold: Number(attendanceThreshold),
        };
      }

      // 📦 Payload
      const payload = {
        name: policyName,
        code: code?.trim() || null,
        type: policyType,
        description: policyDescription,
        calculationMethod,

        activation: {
          value: Number(effectiveValue),
          unit: effectiveUnit,
          from:
            effectiveFrom === "date of joining"
              ? "date_of_joining"
              : "date_of_confirmation",
        },

        rules,

        features: {
          allowHalfDay,
          allowShortLeave,
        },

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

      // 🚀 API CALL
      const res = await fetch("/api/leave-policy/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      // 🛡 SAFE RESPONSE PARSING
      let data = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }

      // ❌ API ERROR
      if (!res.ok) {
        throw new Error(
          data?.error ||
            data?.message ||
            `Request failed with status ${res.status}`,
        );
      }

     // ✅ Step 2: Extract Opening Balance (Handles Attendance Reward correctly)
      let openingBalance = 0;

      if (calculationMethod === "standard") {
        openingBalance = rules.standard?.allowance || 0;
      } else if (calculationMethod === "grant_based") {
        openingBalance = rules.grant?.grantAmount || 0;
      } else if (calculationMethod === "attendance_based") {
        openingBalance = 0; // ✅ Uses attendanceReward
      } else if (calculationMethod === "experience_based") {
        openingBalance = 0; // Calculated later
      }

      // 🚀 Step 3: Initialize Leave Balances
      await fetch("/api/leave-policy/balance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leavePolicyId: data.id || data._id,
          cycle: new Date(effectiveDate).getFullYear().toString(),
          openingBalance,
        }),
      });
       
      // ✅ SUCCESS TOAST
      setToastType("success");
      setToastMessage("Leave policy created successfully");
      setToastKey((prev) => prev + 1); // 🔥 force re-render
      setShowToast(true);

      // 🏁 REDIRECT AFTER SUCCESS
      setTimeout(() => {
        router.push("/main/LeavePolicyList");
      }, 1500);
    } catch (err) {
      // ❌ ERROR TOAST (DUPLICATE CODE WILL SHOW)
      setToastType("error");
      setToastMessage(err.message);
      setToastKey((prev) => prev + 1); // 🔥 force re-render
      setShowToast(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!showToast) return;

    const timer = setTimeout(() => {
      setShowToast(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, [toastKey, showToast]);

  return (
    <div className="flex w-full min-h-screen bg-[#FBFBFD] text-[#1C1C1E] font-sans relative selection:bg-indigo-100">
      {showToast && (
        <div
          key={toastKey}
          className="fixed top-8 left-1/2 -translate-x-1/2 z-[150] animate-in fade-in slide-in-from-top-4 duration-500"
        >
          <div className="bg-white/80 backdrop-blur-2xl border border-white/50 px-6 py-4 rounded-[24px] shadow-[0_20px_40px_rgba(0,0,0,0.08)] flex items-center gap-4">
            {/* ICON */}
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-white shadow-lg
          ${
            toastType === "success"
              ? "bg-emerald-500 shadow-emerald-500/20"
              : "bg-red-500 shadow-red-500/20"
          }`}
            >
              {toastType === "success" ? (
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
                    d="M5 13l4 4L19 7"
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
                    strokeWidth="3"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              )}
            </div>

            {/* MESSAGE */}
            <p className="text-[14px] font-semibold text-[#1C1C1E]">
              {toastMessage}
            </p>
          </div>
        </div>
      )}

      {/* SIDEBAR */}
      <div className="w-[420px] p-10 flex flex-col border-r border-gray-200/40 bg-white/60 backdrop-blur-2xl sticky top-0 h-screen overflow-y-auto z-20">
        <div className="mb-12">
          <h3 className="text-[12px] font-bold uppercase tracking-[0.25em] text-[#86868B] mb-8 px-2">
            Policy Configuration
          </h3>
          <div className="space-y-4">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-start w-full p-6 rounded-[28px] transition-all duration-400 group ${activeTab === item.id ? "bg-white shadow-[0_12px_30px_rgba(0,0,0,0.03)] scale-[1.02]" : "hover:bg-white/40"}`}
              >
                <div
                  className={`flex items-center justify-center min-w-[40px] h-[40px] rounded-[14px] text-[14px] font-bold transition-all duration-300 ${activeTab === item.id ? "bg-[#5B51EF] text-white shadow-lg shadow-indigo-500/30" : "bg-gray-100/50 text-[#86868B]"}`}
                >
                  {item.id}
                </div>
                <div className="ml-5 flex flex-col text-left">
                  <span
                    className={`text-[15px] transition-all ${activeTab === item.id ? "font-bold text-[#1C1C1E]" : "font-semibold text-[#86868B]"}`}
                  >
                    {item.label}
                  </span>
                  {activeTab === item.id && (
                    <span className="text-[13px] mt-1 text-[#86868B] animate-in fade-in slide-in-from-left-2">
                      {item.desc}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="pt-20 px-20 pb-12">
          <h1 className="text-[44px] font-bold tracking-tight text-[#1C1C1E] leading-tight">
            {currentItem.label}
            <span className="text-[#5B51EF]">.</span>
          </h1>
          <p className="mt-4 text-[17px] text-[#636366] font-medium max-w-[600px] leading-relaxed">
            {currentItem.headerDesc}
          </p>
        </div>

        <div className="px-20 space-y-10 max-w-[1000px] pb-24">
          {/* PRIMARY INFO */}
          <div className="bg-white rounded-[32px] p-10 shadow-[0_4px_24px_rgba(0,0,0,0.02)] border border-white/80">
            <div className="grid grid-cols-2 gap-10 mb-10">
              <div className="flex flex-col">
                <label className="text-[12px] font-bold text-[#86868B] uppercase tracking-[0.15em] mb-4 ml-1">
                  Name *
                </label>
                <input
                  type="text"
                  value={policyName}
                  onChange={(e) => setPolicyName(e.target.value)}
                  placeholder="e.g. Annual Vacation"
                  className="w-full h-14 px-6 rounded-[20px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF]/40 outline-none text-[15px] font-medium transition-all"
                />
              </div>
              <div className="flex flex-col">
                <label className="text-[12px] font-bold text-[#86868B] uppercase tracking-[0.15em] mb-4 ml-1">
                  Code
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. AL"
                  className="w-full h-14 px-6 rounded-[20px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF]/40 outline-none text-[15px] font-medium transition-all"
                />
              </div>
            </div>
            <div className="flex flex-col mb-10">
              <label className="text-[12px] font-bold text-[#86868B] uppercase tracking-[0.15em] mb-4 ml-1">
                Type *
              </label>
              <div className="relative">
                <select
                  className="w-full h-14 px-6 rounded-[20px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF]/40 outline-none text-[15px] font-medium appearance-none cursor-pointer"
                  value={policyType}
                  onChange={(e) => setPolicyType(e.target.value)}
                >
                  <option value="paid">Paid</option>
                  <option value="unpaid">Unpaid</option>
                  <option value="on_duty">On Duty</option>
                  <option value="restricted_holiday">Restricted Holiday</option>
                </select>
                <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-[#86868B]">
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
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>
              </div>
            </div>
            <div className="flex flex-col">
              <label className="text-[12px] font-bold text-[#86868B] uppercase tracking-[0.15em] mb-4 ml-1">
                Description
              </label>
              <textarea
                value={policyDescription}
                onChange={(e) => setPolicyDescription(e.target.value)}
                rows="4"
                placeholder="How does this policy work?"
                className="w-full p-6 rounded-[20px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF]/40 outline-none text-[15px] font-medium resize-none transition-all"
              ></textarea>
            </div>
          </div>

          {/* EFFECTIVE AFTER */}
          <div className="p-10 bg-white rounded-[32px] shadow-[0_4px_24px_rgba(0,0,0,0.02)] border border-white/80">
            <h4 className="text-[17px] font-bold text-[#1C1C1E] mb-8">
              Service Activation
            </h4>
            <div className="flex items-center gap-5 flex-wrap">
              <input
                type="number"
                value={effectiveValue}
                onChange={(e) => setEffectiveValue(e.target.value)}
                className="w-24 h-14 px-5 rounded-[18px] bg-[#F5F5F7] border border-transparent outline-none text-[16px] font-bold text-center text-[#5B51EF]"
              />
              <div className="relative min-w-[180px]">
                <select
                  value={effectiveUnit}
                  onChange={(e) => setEffectiveUnit(e.target.value)}
                  className="w-full h-14 px-6 rounded-[18px] bg-[#F5F5F7] border border-transparent outline-none text-[15px] font-semibold appearance-none cursor-pointer"
                >
                  <option value="days">Days</option>
                  <option value="months">Months</option>
                  <option value="years">Years</option>
                </select>
              </div>
              <span className="text-[15px] text-[#86868B] font-bold uppercase tracking-widest px-2">
                from
              </span>
              <div className="relative min-w-[240px]">
                <select
                  value={effectiveFrom}
                  onChange={(e) => setEffectiveFrom(e.target.value)}
                  className="w-full h-14 px-6 rounded-[18px] bg-indigo-50/50 border border-indigo-100/50 outline-none text-[15px] font-bold text-[#5B51EF] appearance-none cursor-pointer"
                >
                  <option value="date of joining">Date of Joining</option>
                  <option value="date of confirmation">
                    Date of Confirmation
                  </option>
                </select>
              </div>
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
                  /* TAB 4: ATTENDANCE BASED SETTINGS */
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
                            className="w-20 h-14 rounded-l-[18px] bg-white border-r-0 border-transparent text-center font-bold text-[#5B51EF] outline-none"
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
                            className="w-20 h-14 rounded-l-[18px] bg-white border-r-0 border-transparent text-center font-bold text-[#5B51EF] outline-none"
                          />
                          <div className="h-14 px-4 flex items-center bg-white border-l border-gray-100 rounded-r-[18px] text-[13px] font-bold text-[#86868B] uppercase tracking-wider">
                            Present
                          </div>
                        </div>
                      </div>

                      <div className="flex items-start gap-4 p-5 bg-white rounded-2xl border border-gray-100">
                        <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-[#5B51EF] flex-shrink-0">
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2.5"
                              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                        </div>
                        <p className="text-[14px] text-[#636366] leading-relaxed font-medium">
                          Balances update automatically once the threshold is
                          met. Calculations include &quot;Present&quot; and
                          &quot;Half-Day&quot; attendance marks.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : activeTab === 3 ? (
                  /* TAB 3: GRANT BASED SETTINGS */
                  <div className="space-y-8">
                    <div className="flex flex-col">
                      <label className="text-[12px] font-bold text-[#86868B] uppercase tracking-[0.1em] mb-4 ml-1">
                        Total Entitlement
                      </label>
                      <input
                        type="number"
                        value={totalDaysGranted}
                        onChange={(e) => setTotalDaysGranted(e.target.value)}
                        className="w-full h-14 px-6 rounded-[20px] bg-[#F5F5F7] border-none outline-none text-[16px] font-bold text-[#1C1C1E]"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[12px] font-bold text-[#86868B] uppercase tracking-[0.1em] mb-4 ml-1">
                        Minimum Tenure (Days)
                      </label>
                      <input
                        type="number"
                        value={minTenure}
                        onChange={(e) => setMinTenure(e.target.value)}
                        className="w-full h-14 px-6 rounded-[20px] bg-[#F5F5F7] border-none outline-none text-[16px] font-bold text-[#1C1C1E]"
                      />
                    </div>
                  </div>
                ) : activeTab === 2 ? (
                  /* TAB 2: EXPERIENCE SLABS */
                  <div className="space-y-4 mb-8">
                    {experienceSlabs.map((slab) => (
                      <div
                        key={slab.id}
                        className="flex items-center gap-4 p-8 rounded-[28px] bg-[#F5F5F7] border border-transparent hover:bg-white hover:shadow-xl hover:shadow-gray-200/40 transition-all duration-300"
                      >
                        <div className="flex-1 grid grid-cols-3 gap-8">
                          <div className="flex flex-col gap-3">
                            <label className="text-[11px] font-bold text-[#86868B] uppercase tracking-widest ml-1">
                              Min (Yrs)
                            </label>
                            <input
                              type="number"
                              value={slab.min}
                              onChange={(e) =>
                                updateSlab(slab.id, "min", e.target.value)
                              }
                              className="w-full h-12 px-5 rounded-[14px] bg-white border-none text-[16px] font-bold text-[#1C1C1E]"
                            />
                          </div>
                          <div className="flex flex-col gap-3">
                            <label className="text-[11px] font-bold text-[#86868B] uppercase tracking-widest ml-1">
                              Max (Yrs)
                            </label>
                            <input
                              type="number"
                              value={slab.max}
                              onChange={(e) =>
                                updateSlab(slab.id, "max", e.target.value)
                              }
                              className="w-full h-12 px-5 rounded-[14px] bg-white border-none text-[16px] font-bold text-[#1C1C1E]"
                            />
                          </div>
                          <div className="flex flex-col gap-3">
                            <label className="text-[11px] font-bold text-[#86868B] uppercase tracking-widest ml-1">
                              Days
                            </label>
                            <input
                              type="number"
                              value={slab.leaves}
                              onChange={(e) =>
                                updateSlab(slab.id, "leaves", e.target.value)
                              }
                              className="w-full h-12 px-5 rounded-[14px] bg-white border-none text-[16px] font-bold text-[#5B51EF]"
                            />
                          </div>
                        </div>
                        <button
                          onClick={() => removeSlab(slab.id)}
                          className="p-3 rounded-xl text-[#FF3B30] hover:bg-red-50 transition-colors mt-8"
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
                      className="w-full py-5 rounded-[24px] border-2 border-dashed border-gray-200 text-[14px] font-bold text-[#86868B] hover:border-[#5B51EF] hover:text-[#5B51EF] transition-all flex items-center justify-center gap-2 group"
                    >
                      <span className="text-xl group-hover:scale-125 transition-transform">
                        +
                      </span>{" "}
                      Add New Slab
                    </button>
                  </div>
                ) : (
                  /* TAB 1: STANDARD ENTITLEMENT */
                  <div className="animate-in fade-in duration-300">
                    <div className="p-8 rounded-[28px] bg-[#F5F5F7] mb-10 border border-gray-100/50">
                      <div className="flex items-center gap-4 flex-wrap">
                        <span className="text-[16px] font-bold text-[#636366]">
                          Allowance of
                        </span>
                        <input
                          type="number"
                          placeholder="0"
                          className="w-24 h-12 text-center rounded-[16px] bg-white border-none font-bold text-[#5B51EF] outline-none shadow-sm"
                        />
                        <span className="text-[16px] font-bold text-[#636366]">
                          days granted
                        </span>
                        <select
                          value={entitlementCycle}
                          onChange={(e) => setEntitlementCycle(e.target.value)}
                          className="h-12 px-6 rounded-[16px] bg-white border-none font-bold text-[14px] cursor-pointer shadow-sm text-[#1C1C1E]"
                        >
                          <option value="yearly">Yearly</option>
                          <option value="monthly">Monthly</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-8 pt-8 border-t border-gray-100">
                      <div className="flex items-center justify-between group">
                        <div>
                          <h4 className="text-[15px] font-bold text-[#1C1C1E]">
                            Half-Day Requests
                          </h4>
                          <p className="text-[13px] text-[#86868B] font-medium mt-1">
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

                      <div className="flex items-center justify-between group">
                        <div>
                          <h4 className="text-[15px] font-bold text-[#1C1C1E]">
                            Short Leaves
                          </h4>
                          <p className="text-[13px] text-[#86868B] font-medium mt-1">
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
                className="mt-1 w-6 h-6 rounded-lg border-gray-300 text-[#5B51EF] focus:ring-[#5B51EF] cursor-pointer"
              />
              <div>
                <h4 className="text-[17px] font-bold text-[#1C1C1E]">
                  Reset & Rollover
                </h4>
                <p className="text-[14px] text-[#636366] font-medium leading-relaxed mt-1">
                  Configure how unused balances expire or carry forward to the
                  next period.
                </p>
              </div>
            </div>

            {isResetEnabled && (
              <div className="mt-8 space-y-6 animate-in fade-in slide-in-from-top-2 duration-400">
                <div className="flex items-center gap-4 p-5 rounded-[22px] bg-[#F5F5F7] border border-gray-100/50">
                  <span className="text-[14px] font-bold text-[#636366] uppercase tracking-wider ml-2">
                    Reset
                  </span>
                  <select
                    value={resetCycle}
                    onChange={(e) => setResetCycle(e.target.value)}
                    className="h-11 px-5 rounded-[14px] bg-white border-none font-bold text-[14px] outline-none shadow-sm text-[#1C1C1E]"
                  >
                    <option value="yearly">Yearly</option>
                    <option value="monthly">Monthly</option>
                    <option value="one time">One Time</option>
                  </select>
                  <span className="text-[14px] font-bold text-[#636366] uppercase tracking-wider">
                    on the
                  </span>
                  <select
                    value={resetDay}
                    onChange={(e) => setResetDay(e.target.value)}
                    className="h-11 px-5 rounded-[14px] bg-white border-none font-bold text-[14px] outline-none shadow-sm text-[#1C1C1E]"
                  >
                    <option value="last day">Last Day</option>
                    <option value="first day">First Day</option>
                    <option value="policy date">Policy Date</option>
                  </select>

                  {resetCycle !== "monthly" && (
                    <div className="flex items-center gap-4 animate-in fade-in zoom-in-95 duration-200">
                      <span className="text-[14px] font-bold text-[#636366] uppercase tracking-wider">
                        of
                      </span>
                      <select
                        value={resetMonth}
                        onChange={(e) => setResetMonth(e.target.value)}
                        className="h-11 px-5 rounded-[14px] bg-white border-none font-bold text-[14px] outline-none shadow-sm text-[#1C1C1E]"
                      >
                        <option value="December">December</option>
                        <option value="January">January</option>
                        <option value="policy month">Policy Month</option>
                      </select>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div
                    onClick={() => setCarryForwardUnused(!carryForwardUnused)}
                    className={`flex items-center gap-4 p-6 rounded-[24px] border transition-all duration-300 cursor-pointer ${carryForwardUnused ? "bg-indigo-50/50 border-indigo-200" : "bg-[#FBFBFD] border-gray-100 hover:border-gray-200"}`}
                  >
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-all ${carryForwardUnused ? "bg-[#5B51EF] border-[#5B51EF]" : "bg-white border-gray-300"}`}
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
                    className={`flex items-center gap-4 p-6 rounded-[24px] border transition-all duration-300 cursor-pointer ${encashUnused ? "bg-indigo-50/50 border-indigo-200" : "bg-[#FBFBFD] border-gray-100 hover:border-gray-200"}`}
                  >
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-all ${encashUnused ? "bg-[#5B51EF] border-[#5B51EF]" : "bg-white border-gray-300"}`}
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

          {/* APPLICABILITY */}
          <div className="bg-white rounded-[32px] p-10 shadow-[0_4px_24px_rgba(0,0,0,0.02)] border border-white/80">
            <h4 className="text-[17px] font-bold text-[#1C1C1E] mb-8">
              Applicability
            </h4>
            <div className="flex p-1.5 bg-[#F5F5F7] rounded-[22px] w-fit mb-8">
              <button
                onClick={() => setApplyTo("all")}
                className={`px-8 py-3 rounded-[18px] text-[14px] font-bold transition-all duration-300 ${applyTo === "all" ? "bg-white text-[#5B51EF] shadow-md" : "text-[#86868B] hover:text-[#1C1C1E]"}`}
              >
                Organization Wide
              </button>
              <button
                onClick={() => setApplyTo("specific")}
                className={`px-8 py-3 rounded-[18px] text-[14px] font-bold transition-all duration-300 ${applyTo === "specific" ? "bg-white text-[#5B51EF] shadow-md" : "text-[#86868B] hover:text-[#1C1C1E]"}`}
              >
                Custom Selection
              </button>
            </div>
            {applyTo === "all" ? (
              <div className="p-6 rounded-[20px] bg-indigo-50/30 border border-indigo-100/50 flex items-center gap-4">
                <div className="w-2.5 h-2.5 rounded-full bg-[#5B51EF] animate-pulse"></div>
                <span className="text-[15px] font-semibold text-[#5B51EF]">
                  Standard global policy applied to all active employees.
                </span>
              </div>
            ) : (
              <div className="relative group">
                <input
                  type="text"
                  placeholder="Search by department, role, or location..."
                  className="w-full h-14 pl-14 pr-6 rounded-[20px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF]/40 outline-none text-[15px] font-medium transition-all"
                />
                <svg
                  className="w-6 h-6 absolute left-5 top-1/2 -translate-y-1/2 text-[#86868B] group-focus-within:text-[#5B51EF] transition-colors"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.5"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
            )}
          </div>

          {/* POLICY VALIDITY */}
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
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                  className="w-full h-14 px-6 rounded-[20px] bg-[#F5F5F7] border-none outline-none font-bold text-[15px] text-[#1C1C1E]"
                />
              </div>
              <div className="flex flex-col">
                <label className="text-[12px] font-bold text-[#86868B] uppercase tracking-[0.15em] mb-4 ml-1">
                  Expiration Date
                </label>
                <input
                  type="date"
                  value={expirationDate}
                  onChange={(e) => setExpirationDate(e.target.value)}
                  className="w-full h-14 px-6 rounded-[20px] bg-[#F5F5F7] border-none outline-none font-bold text-[15px] text-[#1C1C1E]"
                />
              </div>
            </div>
          </div>

          {/* ACTIONS */}
          <div className="flex items-center gap-6 pt-12">
            <button
              onClick={handleSave}
              disabled={isLoading}
              className="px-14 py-5 bg-[#5B51EF] text-white text-[14px] font-bold rounded-[24px] shadow-2xl shadow-indigo-500/30 hover:-translate-y-1.5 transition-all active:scale-95 uppercase tracking-widest overflow-hidden relative group disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              <span className="relative z-10">
                {isLoading ? "Updating..." : "Update Policy"}
              </span>
              <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
            </button>

            <button
              onClick={() => router.push("/main/LeavePolicyList")}
              className="px-10 py-5 text-[14px] font-bold text-[#86868B] hover:text-[#1C1C1E] transition-colors uppercase tracking-widest"
            >
              Discard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
