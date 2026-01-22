"use client";

import { useState } from "react";
import {
  DollarSign,
  Plus,
  CheckCircle,
  MinusCircle,
  Gauge,
  User,
  Save,
  Loader2,
} from "lucide-react";

// ========= CUSTOM TOAST =========
const Toast = ({ message, visible }) => (
  <div
    className={`fixed top-5 right-5 px-4 py-2 rounded-lg shadow-lg bg-emerald-500 text-white transition-transform transform ${
      visible ? "translate-x-0" : "translate-x-20"
    }`}
    style={{ zIndex: 9999 }}
  >
    {message}
  </div>
);

// UTILITIES
const formatPKR = (amount) => {
  const safeAmount = isFinite(amount) ? amount : 0;
  return safeAmount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const calculateNetMonthlyPay = (details) => {
  if (!details || typeof details.basicSalary === "undefined") {
    return { netPay: 0, totalAllowance: 0, totalDeduction: 0 };
  }

  const basicSalary = parseFloat(details.basicSalary || 0);
  const totalAllowance = details.allowances.reduce(
    (sum, item) => sum + (item.amount || 0),
    0
  );
  const totalDeduction = details.deductions.reduce(
    (sum, item) => sum + (item.amount || 0),
    0
  );
  const netPay = basicSalary + totalAllowance - totalDeduction;

  return {
    netPay: parseFloat(netPay.toFixed(2)),
    totalAllowance: parseFloat(totalAllowance.toFixed(2)),
    totalDeduction: parseFloat(totalDeduction.toFixed(2)),
  };
};

// SUB-COMPONENTS -------------------------------------------------
const PayrollItem = ({ item, isDeduction, onDelete }) => {
  const safeAmount = isFinite(item.amount) ? item.amount : 0;
  const amountDisplay = formatPKR(safeAmount);
  const icon = isDeduction ? (
    <MinusCircle className="w-5 h-5 text-red-500" />
  ) : (
    <CheckCircle className="w-5 h-5 text-green-500" />
  );

  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-200 last:border-b-0 hover:bg-gray-50 transition-colors rounded-md px-3">
      <div className="flex items-center space-x-3">
        {icon}
        <span className="font-medium text-gray-700">{item.name}</span>
      </div>
      <div className="flex items-center space-x-4 flex-shrink-0">
        <span
          className={`text-base font-semibold ${
            isDeduction ? "text-red-600" : "text-gray-900"
          } w-24 text-right`}
        >
          {amountDisplay}
        </span>
        <button
          onClick={() => onDelete(item.id)}
          className={`p-1 rounded-lg ${
            isDeduction
              ? "bg-red-100 hover:bg-red-200"
              : "bg-gray-100 hover:bg-gray-200"
          } text-gray-500 hover:text-gray-700 transition-colors`}
        >
          <MinusCircle className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

const AddItemForm = ({ onAddItem, isDeduction }) => {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const color = isDeduction ? "red" : "green";

  const handleSubmit = (e) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (name.trim() && !isNaN(parsedAmount) && parsedAmount > 0) {
      onAddItem({ name: name.trim(), amount: parsedAmount, isDeduction });
      setName("");
      setAmount("");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`p-4 mt-4 rounded-lg border-2 border-${color}-100 bg-${color}-50/30 flex space-x-3 shadow-md`}
    >
      <input
        type="text"
        placeholder="Item Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 placeholder-gray-500"
        required
      />
      <div className="relative flex items-center">
        <span className="absolute left-3 text-gray-500 text-sm">Rs.</span>
        <input
          type="number"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-32 p-2 pl-10 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-right text-gray-900 placeholder-gray-500"
          min="1"
          step="0.01"
          required
        />
      </div>
      <button
        type="submit"
        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center shadow"
      >
        <Plus className="w-4 h-4 mr-1" /> Add
      </button>
    </form>
  );
};

// YEAR + MONTH SELECTOR ------------------------------------------
const monthList = [
  "Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"
];

export const YearMonthSelector = ({ year, setYear, month, setMonth }) => {
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 11 }, (_, i) => currentYear - i);

  return (
    <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 mb-8">
      <h4 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-3">
        🗓 Payroll Period
      </h4>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-gray-700 font-medium mb-2">
            Select Year
          </label>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-full p-3 border rounded-lg text-gray-900 focus:ring-indigo-500 focus:border-indigo-500 shadow-sm"
          >
            {years.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-gray-700 font-medium mb-2">
            Select Month
          </label>

          {/* MODERN MONTH BUTTONS */}
          <div className="grid grid-cols-6 gap-2 cursor-pointer">
            {monthList.map((m, idx) => (
              <button
                key={m}
                onClick={() => setMonth(idx)}
                className={`p-2 rounded-full text-sm font-semibold transition-all duration-200 border flex justify-center items-center ${
                  month === idx 
                    ? "bg-indigo-600 text-white border-indigo-700 shadow-md scale-105"
                    : "bg-gray-100 text-gray-700 border-gray-300 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-300"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// MAIN COMPONENT -------------------------------------------------
export const PayrollDetails = ({
  selectedEmployee,
  selectedDetails,
  setSelectedDetails,
  isLoadingDetails,
  errorDetails,
  year,
  month,
  setYear,
  setMonth,
}) => {


  const [isAddingAllowance, setIsAddingAllowance] = useState(false);
  const [isAddingDeduction, setIsAddingDeduction] = useState(false);

  // ===== TOAST STATE =====
  const [toast, setToast] = useState({ message: "", visible: false });
  const showToast = (msg, duration = 3000) => {
    setToast({ message: msg, visible: true });
    setTimeout(() => setToast({ message: "", visible: false }), duration);
  };

  

  const payrollSummary = selectedDetails
    ? calculateNetMonthlyPay(selectedDetails)
    : null;

  const handleBasicSalaryChange = (e) => {
    const value = e.target.value;
    const numericValue = value === "" ? "" : parseFloat(value) || 0;
    setSelectedDetails((prev) => ({ ...prev, basicSalary: numericValue }));
  };

  const handleDeleteItem = (itemId, isDeduction) => {
    setSelectedDetails((prev) => {
      const key = isDeduction ? "deductions" : "allowances";
      return { ...prev, [key]: prev[key].filter((item) => item.id !== itemId) };
    });
  };

  const handleNewItem = ({ name, amount, isDeduction }) => {
    setSelectedDetails((prev) => {
      const key = isDeduction ? "deductions" : "allowances";
      const newItem = { id: Date.now() + Math.random(), name, amount };
      return { ...prev, [key]: [...prev[key], newItem] };
    });
    isDeduction ? setIsAddingDeduction(false) : setIsAddingAllowance(false);
  };

  // ============== SAVE PAYROLL TO API ==============
  const handleSavePayroll = async () => {
    if (!selectedEmployee) {
      showToast("Please select an employee!");
      return;
    }

    const payload = {
      userId: selectedEmployee.id,
      year,
      month: month, // backend expects 1-based month
      basicSalary: selectedDetails.basicSalary,
      allowances: selectedDetails.allowances,
      deductions: selectedDetails.deductions,
    };

    try {
      const res = await fetch(
        "/api/payroll/payslips/setup/updatemonthly",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) throw new Error("Failed to save");

      showToast("Payroll saved successfully!");
    } catch (err) {
      showToast("Error saving payroll!");
    }
  };

  return (
    <div className="flex-1 bg-gray-50 overflow-y-auto p-6">

      {/* ===== TOAST RENDER ===== */}
      {toast.visible && <Toast message={toast.message} visible={toast.visible} />}

      <div className="sticky top-0 z-10 p-6 bg-white border-b shadow-sm cursor-default select-none">
        <h1 className="text-3xl font-extrabold text-gray-900 cursor-default">
          💰 Payroll Setup
        </h1>
      </div>

      <div className="p-6 lg:p-8 space-y-10">
        {isLoadingDetails ? (
          <div className="flex flex-col items-center justify-center min-h-[400px] bg-indigo-50 rounded-xl border p-8 shadow-md">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mb-4" />
            <p className="text-xl font-medium text-gray-700">
              Loading Payroll Data...
            </p>
          </div>
        ) : errorDetails ? (
          <div className="flex flex-col items-center justify-center min-h-[400px] bg-red-50 border border-red-200 p-8 rounded-xl shadow-md">
            <p className="text-xl font-medium text-red-700 mb-2">
              Error Loading Details
            </p>
            <p className="text-red-500 text-center">{errorDetails}</p>
          </div>
        ) : !selectedEmployee ? (
          <div className="flex flex-col items-center justify-center min-h-[400px] bg-indigo-50 rounded-xl border p-8 shadow-inner">
            <User className="h-10 w-10 text-indigo-600 mb-4" />
            <p className="text-2xl font-bold text-gray-800 mb-2">
              Select an Employee
            </p>
            <p className="text-gray-600">
              Choose an employee from the left panel to begin.
            </p>
          </div>
        ) : (
          <>
            {/* EMPLOYEE HEADER */}
            <div className="p-6 rounded-2xl shadow-xl text-white bg-gradient-to-br from-indigo-700 to-purple-600 border border-indigo-500">
              <div className="flex items-center space-x-4">
                <div className="p-3 rounded-full bg-white/20">
                  <User className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-3xl font-bold cursor-pointer">
                    {selectedEmployee.name}
                  </h3>
                  <p className="text-md opacity-80 cursor-pointer">{selectedEmployee.title}</p>
                </div>
              </div>
            </div>

            {/* YEAR MONTH SELECTOR */}
            <YearMonthSelector
              year={year}
              setYear={setYear}
              month={month}
              setMonth={setMonth}
            />

            {/* SUMMARY */}
            {payrollSummary && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 rounded-xl bg-green-50 border-l-4 border-green-500 shadow-md hover:shadow-lg transition-shadow">
                  <p className="text-sm text-green-700 mb-2 flex items-center">
                    <CheckCircle className="w-4 h-4 mr-2 cursor-default select-none" /> Total Allowances
                  </p>
                  <p className="text-2xl font-bold text-gray-800 cursor-default select-none">
                    Rs. {formatPKR(payrollSummary.totalAllowance)}
                  </p>
                </div>

                <div className="p-6 rounded-xl bg-red-50 border-l-4 border-red-500 shadow-md hover:shadow-lg transition-shadow">
                  <p className="text-sm text-red-700 mb-2 flex items-center">
                    <MinusCircle className="w-4 h-4 mr-2 cursor-default select-none" /> Total Deductions
                  </p>
                  <p className="text-2xl font-bold text-gray-800 cursor-default select-none">
                    Rs. {formatPKR(payrollSummary.totalDeduction)}
                  </p>
                </div>

                <div className="p-6 rounded-xl bg-indigo-50 border-l-4 border-indigo-600 shadow-md hover:shadow-lg transition-shadow">
                  <p className="text-sm text-indigo-700 mb-2 flex items-center">
                    <Gauge className="w-4 h-4 mr-2 cursor-default select-none" /> Net Monthly Pay
                  </p>
                  <p className="text-2xl font-extrabold text-indigo-800 cursor-default select-none">
                    Rs. {formatPKR(payrollSummary.netPay)}
                  </p>
                </div>
              </div>
            )}

            {/* BASIC SALARY */}
            <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 hover:shadow-xl transition-shadow">
              <h4 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-3 flex items-center">
                <DollarSign className="w-5 h-5 mr-2 text-indigo-500 cursor-default select-none" /> Basic
                Salary
              </h4>
              <input
                type="number"
                value={selectedDetails?.basicSalary === "" ? "" : selectedDetails?.basicSalary ?? ""}
                onChange={handleBasicSalaryChange}
                className="w-full text-xl font-bold text-indigo-600 text-right p-3 border rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            {/* ALLOWANCES + DEDUCTIONS */}
            {["allowances", "deductions"].map((type) => (
              <div
                key={type}
                className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 hover:shadow-xl transition-shadow"
              >
                <div className="flex justify-between items-center mb-4 border-b pb-3">
                  <h4 className="text-lg font-semibold text-gray-800 flex items-center">
                    {type === "allowances" ? (
                      <Plus className="w-5 h-5 mr-2 text-green-500" />
                    ) : (
                      <MinusCircle className="w-5 h-5 mr-2 text-red-500" />
                    )}
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </h4>

                  <button
                    onClick={() =>
                      type === "allowances"
                        ? setIsAddingAllowance(!isAddingAllowance)
                        : setIsAddingDeduction(!isAddingDeduction)
                    }
                    className="px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors"
                  >
                    <Plus className="w-4 h-4 mr-1 inline" />{" "}
                    {type === "allowances"
                      ? isAddingAllowance
                        ? "Close"
                        : "Add"
                      : isAddingDeduction
                      ? "Close"
                      : "Add"}
                  </button>
                </div>

                {(type === "allowances"
                  ? isAddingAllowance
                  : isAddingDeduction) && (
                  <AddItemForm
                    onAddItem={handleNewItem}
                    isDeduction={type === "deductions"}
                  />
                )}

                {selectedDetails &&
                  (selectedDetails[type] || []).map((item, index) => (
                    <PayrollItem
                      key={
                        item.id ??
                        `${type}-${item.name}-${item.amount}-${index}`
                      }
                      item={item}
                      isDeduction={type === "deductions"}
                      onDelete={(id) =>
                        handleDeleteItem(id, type === "deductions")
                      }
                    />
                  ))}
              </div>
            ))}

            {/* SAVE BUTTON WITH API CALL */}
            <button
              onClick={handleSavePayroll}
              className="w-full px-6 py-4 bg-indigo-600 text-white rounded-xl text-lg shadow-xl hover:bg-indigo-700 transition-all flex items-center justify-center"
            >
              <Save className="w-5 h-5 mr-2 inline-block" /> Save Payroll
              Configuration
            </button>
          </>
        )}
      </div>
    </div>
  );
};
