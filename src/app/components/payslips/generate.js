"use client";

import { useState, useEffect, useMemo } from "react";
import { Loader2, ChevronDown, ChevronUp, FileText, Search, X, CheckCircle2 } from "lucide-react";

import EmployeeListItem from "../payslips/generateSubcomponent/EmployeeList";
import PayslipPreview from "../payslips/generateSubcomponent/PayslipPreview";

const months = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export default function Generate() {
  const currentYear = new Date().getFullYear();
  const currentMonthIndex = new Date().getMonth(); // 0-11
  
  const [selectedIds, setSelectedIds] = useState([]);
  // Set default month to current month string (e.g., "Jan")
  const [month, setMonth] = useState(months[currentMonthIndex]);
  const [year, setYear] = useState(currentYear);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState(""); 
  
  const [expandedIds, setExpandedIds] = useState([]);
  const [expandedPayslipIds, setExpandedPayslipIds] = useState([]);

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
        setExpandedIds([]);
      } catch (err) {
        console.error("❌ Fetch Error:", err);
      }
    }
    fetchData();
  }, [year, month]);

  // --------------------- SELECTION & TOGGLES ---------------------
  const handleToggleEmployee = (id) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );

  const handleSelectAll = () => setSelectedIds(employees.map((e) => e.id));
  const handleDeselectAll = () => setSelectedIds([]);

  const toggleExpand = (id) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const togglePayslipExpand = (index) => {
    setExpandedPayslipIds((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  // --------------------- FILTER LOGIC ---------------------
  const filteredEmployees = employees.filter((emp) =>
    emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredPayslips = payslipData.filter((slip) =>
    slip.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
          id: emp.id,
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
    setExpandedPayslipIds([0]);
    setSearchQuery(""); 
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

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-8 lg:p-12 relative text-gray-900">
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #cbd5e1;
        }

        .no-internal-header > div > div:first-of-type {
          display: none !important;
        }
        
        .no-internal-header > div {
          padding-top: 0 !important;
          margin-top: 0 !important;
        }
      `}</style>
      
      {/* CONTROLS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 p-4 rounded-xl border border-gray-100 bg-white shadow-sm space-y-4 md:space-y-0">
        <select
          value={year}
          onChange={(e) => {
            const selectedYear = Number(e.target.value);
            setYear(selectedYear);
            // If selecting current year and current month is ahead of allowed, reset month
            if (selectedYear === currentYear && months.indexOf(month) > currentMonthIndex) {
              setMonth(months[currentMonthIndex]);
            }
          }}
          className="p-2 border border-gray-200 rounded-md text-gray-800 font-medium bg-white w-full sm:w-36 md:w-48 lg:w-56 hover:border-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-400 cursor-pointer"
        >
          {yearOptions.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>

        <div className="flex flex-wrap gap-2">
          {months.map((m, idx) => {
            // Logic to disable future months in current year
            const isFutureMonth = year === currentYear && idx > currentMonthIndex;
            
            return (
              <button
                key={m}
                disabled={isFutureMonth}
                onClick={() => !isFutureMonth && setMonth(m)}
                className={`px-3 sm:px-4 py-1 sm:py-1.5 rounded-lg text-xs sm:text-sm font-medium transition transform duration-200 ease-in-out 
                  ${isFutureMonth ? "bg-gray-50 text-gray-300 cursor-not-allowed opacity-60" : "cursor-pointer"} 
                  ${month === m && !isFutureMonth
                    ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg scale-105 animate-pulse"
                    : !isFutureMonth ? "bg-gray-100 text-gray-700 hover:bg-gray-200 hover:scale-105 hover:shadow-md" : ""
                  }`}
              >
                {m}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4">
          <button onClick={handleSelectAll} className="text-sm font-medium text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer">
            Select All
          </button>
          <button onClick={handleDeselectAll} className="text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors cursor-pointer">
            Deselect All
          </button>
          <button
            onClick={handleGeneratePayslips}
            disabled={selectedIds.length === 0 || loading}
            className={`px-4 py-2 text-white font-semibold rounded-md transition-colors flex items-center justify-center gap-2 
              ${loading ? "bg-indigo-400 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700"} 
              disabled:bg-indigo-300 shadow cursor-pointer`}
          >
            {loading ? (
              <><Loader2 className="animate-spin h-5 w-5" /> Processing...</>
            ) : (
              `Generate Payslips (${selectedIds.length})`
            )}
          </button>
        </div>
      </div>

      {/* SEARCH AREA */}
      <div className="mb-6 space-y-3">
        <div className="relative group">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <Search size={18} className="text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
          </div>
          <input
            type="text"
            placeholder="Search by employee name or designation..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-10 py-3 bg-white border border-gray-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm text-gray-900 placeholder:text-gray-400"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery("")}
              className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {searchQuery && filteredEmployees.length > 0 && (
          <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 animate-in fade-in slide-in-from-top-2 duration-300">
            <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-2 px-1">Quick Select Matching Employees</p>
            <div className="flex flex-wrap gap-2">
              {filteredEmployees.map((emp) => (
                <button
                  key={emp.id}
                  onClick={() => handleToggleEmployee(emp.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    selectedIds.includes(emp.id)
                      ? "bg-indigo-600 border-indigo-600 text-white shadow-sm"
                      : "bg-white border-gray-200 text-gray-600 hover:border-indigo-300"
                  }`}
                >
                  {selectedIds.includes(emp.id) && <CheckCircle2 size={14} />}
                  {emp.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-2 max-h-[60vh] overflow-y-auto custom-scrollbar pr-2">
          <div className="flex items-center justify-between mb-2 px-1">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Employee List</h3>
            <span className="text-[10px] bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full font-bold">
              {filteredEmployees.length} Results
            </span>
          </div>
          {filteredEmployees.map((emp) => {
            const isExpanded = expandedIds.includes(emp.id);
            const initials = emp.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
            
            return (
              <div key={emp.id} className={`bg-white rounded-lg border shadow-sm overflow-hidden transition-all duration-200 ${selectedIds.includes(emp.id) ? 'border-indigo-200 ring-1 ring-indigo-50' : 'border-gray-100'}`}>
                <div 
                  onClick={() => toggleExpand(emp.id)}
                  className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50"
                >
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-xs border ${selectedIds.includes(emp.id) ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-indigo-50 text-indigo-600 border-indigo-100'}`}>
                      {selectedIds.includes(emp.id) ? <CheckCircle2 size={16} /> : initials}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-gray-800">{emp.name}</h4>
                      <p className="text-[10px] text-gray-500 font-medium">
                        {emp.title} <span className="mx-1 text-gray-300">•</span> <span className="text-emerald-500">Active</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <input 
                      type="checkbox" 
                      checked={selectedIds.includes(emp.id)}
                      onChange={(e) => {
                        e.stopPropagation();
                        handleToggleEmployee(emp.id);
                      }}
                      className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    {isExpanded ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                  </div>
                </div>
                
                {isExpanded && (
                  <div className="px-4 pb-4 border-t border-gray-50 pt-2 animate-in fade-in slide-in-from-top-1 duration-200">
                    <div className="no-internal-header">
                      <EmployeeListItem
                        employee={emp}
                        isSelected={selectedIds.includes(emp.id)}
                        onToggle={handleToggleEmployee}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {filteredEmployees.length === 0 && (
            <div className="text-center py-10 text-gray-400 text-sm italic bg-white rounded-xl border border-dashed border-gray-200">
              No employees found matching {searchQuery}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 space-y-2 max-h-[60vh] overflow-y-auto custom-scrollbar pr-2">
          <div className="flex items-center justify-between mb-2 px-1">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Payslip Preview</h3>
            {generated && (
              <span className="text-[10px] bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full font-bold">
                {filteredPayslips.length} Generated
              </span>
            )}
          </div>
          {filteredPayslips.length > 0 ? (
            filteredPayslips.map((slip, idx) => {
              const isExpanded = expandedPayslipIds.includes(idx);
              const slipInitials = slip.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);

              return (
                <div key={idx} className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden transition-all duration-200">
                  <div 
                    onClick={() => togglePayslipExpand(idx)}
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs border border-emerald-100">
                        {slipInitials}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-gray-800">{slip.name}</h4>
                        <p className="text-[10px] text-gray-500 font-medium">
                          {slip.period} <span className="mx-1 text-gray-300">•</span> <span className="text-indigo-500 uppercase">Generated</span>
                        </p>
                      </div>
                    </div>
                    {isExpanded ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                  </div>
                  {isExpanded && (
                    <div className="p-4 border-t border-gray-50 animate-in fade-in slide-in-from-top-1 duration-200">
                      <PayslipPreview
                        payslip={[slip]}
                        formatCurrency={formatCurrency}
                        calculateTotals={calculateTotals}
                      />
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="bg-white rounded-lg border border-dashed border-gray-300 p-8 flex flex-col items-center justify-center text-gray-400">
              <FileText size={32} className="mb-2 opacity-20" />
              <p className="text-sm font-medium">No payslips generated yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}