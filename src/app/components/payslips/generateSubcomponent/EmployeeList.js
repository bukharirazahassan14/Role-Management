"use client";

import { useState } from "react";
import { User, CheckCircle, Plus, Minus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function EmployeeListItem({ employee, isSelected, onToggle }) {
  const [showAllowances, setShowAllowances] = useState(true);
  const [showDeductions, setShowDeductions] = useState(true);

  const formatNumber = (amount) =>
    isFinite(amount)
      ? amount.toLocaleString(undefined, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : "0.00";

  return (
    <motion.button
      initial={{ opacity: 0, y: 3 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={{ scale: 1.01, boxShadow: "0 8px 25px rgba(0,0,0,0.08)" }}
      onClick={() => onToggle(employee.id)}
      className={`w-full text-left p-4 rounded-xl border transition-all duration-300 ${
        isSelected
          ? "bg-white border-indigo-300 shadow-md ring-1 ring-indigo-400"
          : "bg-white border-gray-200 hover:border-indigo-300 hover:shadow-sm"
      }`}
    >
      <div className="flex items-start space-x-4">
        {/* User Icon */}
        <div
          className={`p-3 rounded-full ${
            isSelected
              ? "bg-indigo-600 text-white"
              : "bg-gray-100 text-gray-600"
          }`}
        >
          <User className="h-5 w-5" />
        </div>

        {/* Employee Info + Salary */}
        <div className="flex-1 min-w-0">
          <p
            className={`text-base truncate font-semibold ${
              isSelected ? "text-indigo-800" : "text-gray-900"
            }`}
          >
            {employee.name}
          </p>
          <p className="text-xs text-gray-500 mb-3">
            {employee.title} •{" "}
            <span className="text-xs font-medium text-green-700 bg-green-100 px-1 py-0.5 rounded-full">
              Active
            </span>
          </p>

          {/* Salary & Components */}
          <div className="space-y-2 text-sm font-medium">
            {/* Basic Salary */}
            <div className="flex justify-between items-center px-3 py-1.5 rounded-lg border border-green-200 text-green-700 bg-green-50">
              <span>Basic Salary</span>
              <span>{formatNumber(employee.basicMonthly)}</span>
            </div>

            {/* Allowances Toggle */}
            <div
              className="flex justify-between items-center px-3 py-1.5 rounded-lg border border-green-200 bg-green-50 cursor-pointer hover:bg-green-100"
              onClick={(e) => {
                e.stopPropagation();
                setShowAllowances(!showAllowances);
              }}
            >
              <span className="flex items-center gap-2 text-gray-800 font-semibold">
                {showAllowances ? (
                  <Minus className="h-3 w-3" />
                ) : (
                  <Plus className="h-3 w-3" />
                )}
                Allowances
              </span>
              <span className="text-gray-800 font-semibold">
                {formatNumber(
                  employee.allowances.reduce((a, b) => a + b.amount, 0)
                )}
              </span>
            </div>

            <AnimatePresence>
              {showAllowances &&
                employee.allowances &&
                employee.allowances.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="pl-6 space-y-1"
                  >
                    {employee.allowances.map((a, index) => (
                      <div
                        key={`allow_${employee.id}_${index}`}
                        className="flex justify-between items-center px-3 py-1 rounded-lg border border-green-100 bg-green-50 text-green-700"
                      >
                        <span>{a.name}</span>
                        <span>{formatNumber(a.amount)}</span>
                      </div>
                    ))}
                  </motion.div>
                )}
            </AnimatePresence>

            {/* Deductions Toggle */}
            <div
              className="flex justify-between items-center px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 cursor-pointer hover:bg-red-100"
              onClick={(e) => {
                e.stopPropagation();
                setShowDeductions(!showDeductions);
              }}
            >
              <span className="flex items-center gap-2 text-gray-800 font-semibold">
                {showDeductions ? (
                  <Minus className="h-3 w-3" />
                ) : (
                  <Plus className="h-3 w-3" />
                )}
                Deductions
              </span>
              <span className="text-gray-800 font-semibold">
                {formatNumber(
                  employee.deductions.reduce((a, b) => a + b.amount, 0)
                )}
              </span>
            </div>

            <AnimatePresence>
              {showDeductions &&
                employee.deductions &&
                employee.deductions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="pl-6 space-y-1"
                  >
                    {employee.deductions.map((d, index) => (
                      <div
                        key={`ded_${employee.id}_${index}`}
                        className="flex justify-between items-center px-3 py-1 rounded-lg border border-red-100 bg-red-50 text-red-600"
                      >
                        <span>{d.name}</span>
                        <span>{formatNumber(d.amount)}</span>
                      </div>
                    ))}
                  </motion.div>
                )}
            </AnimatePresence>

            {/* Net Pay */}
            <div className="flex justify-between items-center px-3 py-1.5 rounded-lg border border-indigo-200 text-indigo-700">
              <span>Net Pay</span>
              <span>{formatNumber(employee.netPay)}</span>
            </div>
          </div>
        </div>

        {/* Selection Check */}
        {isSelected && (
          <CheckCircle className="h-5 w-5 text-indigo-600 self-start mt-1" />
        )}
      </div>
    </motion.button>
  );
}
