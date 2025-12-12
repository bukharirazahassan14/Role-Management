"use client";

import { useState, useEffect } from "react";
import { Calendar, CheckCircle, Zap, Loader2 } from "lucide-react";

import EmployeeListItem from "../payslips/generateSubcomponent/EmployeeList";
import PayslipPreview from "../payslips/generateSubcomponent/PayslipPreview";
import StatCard from "../payslips/generateSubcomponent/StatCard";

const months = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export default function Generate() {
  const currentYear = new Date().getFullYear();
  const [selectedIds, setSelectedIds] = useState([]);
  const [month, setMonth] = useState("Dec");
  const [year, setYear] = useState(currentYear);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);

  const [employees, setEmployees] = useState([]);
  const [payslipData, setPayslipData] = useState([]);

  const yearOptions = Array.from({ length: 11 }, (_, i) => currentYear - i);

  // --------------------- FETCH EMPLOYEES ---------------------
  useEffect(() => {
    async function fetchData() {
      try {
        const monthNumber = months.indexOf(month) + 1;
        const res = await fetch(`/api/payroll/generate/userlist?year=${year}&month=${monthNumber}`);
        const data = await res.json();
        setEmployees(data || []);
        setSelectedIds([]);
        setGenerated(false);
        setPayslipData([]);
      } catch (err) {
        console.error("❌ Fetch Error:", err);
      }
    }
    fetchData();
  }, [year, month]);

  // --------------------- EMPLOYEE SELECTION ---------------------
  const handleToggleEmployee = (id) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );

  const handleSelectAll = () => setSelectedIds(employees.map((e) => e.id));
  const handleDeselectAll = () => setSelectedIds([]);

  // --------------------- GENERATE PAYSLIPS ---------------------
  const handleGeneratePayslips = async () => {
    if (!selectedIds.length) return;

    setLoading(true);
    const monthNumber = months.indexOf(month) + 1;

    const generatedPayslips = await Promise.all(
      selectedIds.map(async (id) => {
        const emp = employees.find((e) => e.id === id);
        await fetch("/api/payroll/generate/createinvoices", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: emp.id,
            month: monthNumber,
            year,
            basicSalary: emp.basicMonthly,
            allowances: emp.allowances || [],
            deductions: emp.deductions || [],
            attendanceDeductions: emp.attendanceDeduction || 0,
          }),
        });
        return {
          name: emp.name,
          joiningDate: emp.joiningDate,
          title: emp.title,
          period: `${month} ${year}`,
          basicMonthly: emp.basicMonthly,
          allowances: emp.allowances || [],
          deductions: emp.deductions || [],
          grossPay: emp.grossPay,
          netPay: emp.netPay,
          earnings: [{ name: "Basic Salary", amount: emp.basicMonthly }],
          deductionsList: [{ name: "Deductions", amount: emp.deductions }],
        };
      })
    );

    setPayslipData(generatedPayslips);
    setGenerated(true);
    setLoading(false);
  };

  // --------------------- UTILITIES ---------------------
  const formatCurrency = (amount) => {
    const safeAmount = isFinite(amount) ? amount : 0;
    return safeAmount.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }) + ".00";
  };

  const calculateTotals = (payslip) => {
    if (!payslip) return { grossPay: 0, totalDeductions: 0, netPay: 0 };
    return {
      grossPay: payslip.grossPay ?? 0,
      totalDeductions: payslip.deductions ?? 0,
      netPay: payslip.netPay ?? 0,
    };
  };

  const totalEmployees = employees.length;

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-8 lg:p-12 relative">

      {/* STATS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">

        <StatCard
          icon={<Calendar className="h-5 w-5 text-white" />}
          title="Total Employees"
          value={totalEmployees}
        />

        <StatCard
          icon={<CheckCircle className="h-5 w-5 text-white" />}
          title="Selected"
          value={selectedIds.length}
        />

        <StatCard
          icon={<Zap className="h-5 w-5 text-white" />}
          title="Payslips Generated"
          value={generated ? selectedIds.length : 0}
        />

      </div>

      {/* CONTROLS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 p-4 rounded-xl border border-gray-100 bg-white shadow-sm space-y-4 md:space-y-0">
        
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="p-2 border border-gray-200 rounded-md text-gray-800 font-medium bg-white w-full sm:w-36 md:w-48 lg:w-56 hover:border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-400"
        >
          {yearOptions.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>

        <div className="flex flex-wrap gap-2">
          {months.map((m) => (
            <button
              key={m}
              onClick={() => setMonth(m)}
              className={`px-3 sm:px-4 py-1 sm:py-1.5 rounded-lg text-xs sm:text-sm font-medium transition transform duration-200 ease-in-out ${
                month === m
                  ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg scale-105 animate-pulse"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200 hover:scale-105 hover:shadow-md"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={handleSelectAll}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            Select All
          </button>
          <button
            onClick={handleDeselectAll}
            className="text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors"
          >
            Deselect All
          </button>
          <button
            onClick={handleGeneratePayslips}
            disabled={selectedIds.length === 0 || loading}
            className={`px-4 py-2 text-white font-semibold rounded-md transition-colors flex items-center justify-center gap-2 
              ${loading ? "bg-indigo-400 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700"} 
              disabled:bg-indigo-300 shadow`}
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin h-5 w-5" />
                Processing...
              </>
            ) : (
              `Generate Payslips (${selectedIds.length})`
            )}
          </button>
        </div>
      </div>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Employee List */}
        <div className="lg:col-span-6 space-y-3 p-2">
          {employees.map((emp) => (
            <EmployeeListItem
              key={emp.id}
              employee={emp}
              isSelected={selectedIds.includes(emp.id)}
              onToggle={handleToggleEmployee}
            />
          ))}
        </div>

        {/* Payslip Preview */}
        <div className="lg:col-span-6 p-2">
          <PayslipPreview
            payslip={payslipData}
            formatCurrency={formatCurrency}
            calculateTotals={calculateTotals}
          />
        </div>

      </div>
    </div>
  );
}
