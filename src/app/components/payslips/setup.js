"use client";

import { useState, useEffect } from "react";
import { EmployeeList } from "../payslips/setupSubComponent/EmployeeList";
import { PayrollDetails } from "../payslips/setupSubComponent/PayrollDetails";

const API_EMPLOYEE_LIST = "/api/payroll/payslips/setup/getlist";
const API_PAYROLL_DETAILS = "/api/payroll/payslips/setup/getpayrolldetail";

export default function Generate() {
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [selectedDetails, setSelectedDetails] = useState(null);

  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [errorList, setErrorList] = useState(null);
  const [errorDetails, setErrorDetails] = useState(null);

  const currentDate = new Date();
  const [year, setYear] = useState(currentDate.getFullYear());
  const [month, setMonth] = useState(currentDate.getMonth());

  // Fetch employee list
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        setIsLoadingList(true);
        const response = await fetch(API_EMPLOYEE_LIST);
        if (!response.ok) throw new Error("Failed to fetch employee list.");
        const data = await response.json();
        setEmployees(data);
        setErrorList(null);
      } catch {
        setErrorList("Could not load employee list.");
      } finally {
        setIsLoadingList(false);
      }
    };
    fetchEmployees();
  }, []);

  // Fetch payroll details
  useEffect(() => {
    if (!selectedEmployeeId) {
      setSelectedDetails(null);
      return;
    }

    const fetchDetails = async (userId, year, month) => {
      try {
        setIsLoadingDetails(false);
        setErrorDetails(null);
        const response = await fetch(
          `${API_PAYROLL_DETAILS}?userId=${userId}&year=${year}&month=${
            month
          }`
        );
        if (!response.ok) throw new Error("Failed to fetch payroll details.");
        const data = await response.json();

        if (Object.keys(data).length === 0) {
          setSelectedDetails({
            basicSalary: 0,
            allowances: [],
            deductions: [],
          });
        } else {
          setSelectedDetails({
            ...data,
            basicSalary: parseFloat(data.basicSalary || 0),
          });
        }
      } catch {
        setErrorDetails(
          "Could not load payroll details for the selected employee."
        );
        setSelectedDetails(null);
      } finally {
        setIsLoadingDetails(false);
      }
    };

    fetchDetails(selectedEmployeeId, year, month);
  }, [selectedEmployeeId, year, month]);

  const selectedEmployee = employees.find(
    (emp) => emp.id === selectedEmployeeId
  );

  return (
    <div className="min-h-screen bg-neutral-50 p-4 sm:p-8 lg:p-12">
      <div className="bg-white shadow-2xl rounded-2xl flex flex-col md:flex-row overflow-hidden border border-gray-200 max-w-7xl mx-auto">
        <EmployeeList
          employees={employees}
          selectedEmployeeId={selectedEmployeeId}
          setSelectedEmployeeId={setSelectedEmployeeId}
          isLoadingList={isLoadingList}
          errorList={errorList}
        />

        <PayrollDetails
          selectedEmployee={selectedEmployee}
          selectedDetails={selectedDetails}
          setSelectedDetails={setSelectedDetails}
          isLoadingDetails={isLoadingDetails}
          errorDetails={errorDetails}
          year={year}
          month={month}
          setYear={setYear}
          setMonth={setMonth}
        />
      </div>
    </div>
  );
}
