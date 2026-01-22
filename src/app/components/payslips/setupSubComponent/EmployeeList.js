"use client";

import { Loader2, User, ChevronRight } from "lucide-react";

export const EmployeeCard = ({ employee, isSelected, onClick }) => {
  const IconComponent = User;

  return (
    <button
      onClick={() => onClick(employee.id)}
      className={`w-full text-left p-4 rounded-2xl transition-all duration-300 transform border ${
        isSelected
          ? "bg-indigo-50/70 border-indigo-400 shadow-lg scale-[1.02]"
          : "bg-white border-gray-200 hover:shadow-md hover:scale-[1.01]"
      } flex items-center space-x-4`}
    >
      {/* Avatar */}
      <div
        className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${
          isSelected
            ? "bg-indigo-600 text-white"
            : "bg-gradient-to-br from-indigo-100 via-purple-100 to-pink-100 text-indigo-600"
        } font-bold text-lg`}
      >
        {employee.name
          .split(" ")
          .map((n) => n[0])
          .join("")
          .slice(0, 2)}
      </div>

      {/* Employee Info */}
      <div className="flex-1 min-w-0">
        <div
          className={`text-sm font-semibold truncate ${
            isSelected ? "text-indigo-900" : "text-gray-900"
          }`}
        >
          {employee.name}
        </div>
        <div
          className={`text-xs truncate ${
            isSelected ? "text-indigo-700" : "text-gray-500"
          }`}
        >
          {employee.title || "No Title"}
        </div>
      </div>

      {/* Chevron for selected */}
      {isSelected && <ChevronRight className="w-5 h-5 text-indigo-500" />}
    </button>
  );
};

export const EmployeeList = ({
  employees,
  selectedEmployeeId,
  setSelectedEmployeeId,
  isLoadingList,
  errorList,
}) => {
  return (
    <div className="w-full md:w-[400px] flex flex-col p-6 bg-gray-50 rounded-2xl shadow-inner border border-gray-100">
      {/* Header */}
      <div className="mb-6 p-2">
        <h2 className="text-3xl font-extrabold text-gray-900 mb-2 cursor-default select-none">
          👥 Employees
        </h2>
        <p className="text-sm text-gray-500 cursor-default select-none">
          Select a profile to configure payroll settings.
        </p>
      </div>

      {/* Employee List */}
      <div className="flex-1 overflow-y-auto space-y-3 p-2 cursor-pointer ">
        {isLoadingList && (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
          </div>
        )}

        {errorList && (
          <div className="text-center p-4 text-red-600 bg-red-100 rounded-lg">
            {errorList}
          </div>
        )}

        {!isLoadingList &&
          employees.map((emp) => (
            <EmployeeCard
              key={emp.id}
              employee={emp}
              isSelected={selectedEmployeeId === emp.id}
              onClick={setSelectedEmployeeId}
            />
          ))}
      </div>
    </div>
  );
};
