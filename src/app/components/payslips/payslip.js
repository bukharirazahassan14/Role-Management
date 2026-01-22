"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Download,
  Search,
  Calendar,
  DollarSign,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Lock,
} from "lucide-react";
import {
  PDFDownloadLink,
  Document,
  Page,
  View,
  Text,
  StyleSheet,
} from "@react-pdf/renderer";

// Define months outside the component to avoid useEffect dependency issues
const months = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// -------------------- PDF Styles --------------------
const createStyles = () =>
  StyleSheet.create({
    page: { padding: 30, fontSize: 10, fontFamily: "Helvetica" },
    payslipContainer: {
      borderWidth: 1,
      borderColor: "#e5e7eb",
      borderRadius: 8,
      padding: 20,
      backgroundColor: "#fff",
      marginBottom: 20,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      borderBottomWidth: 1,
      borderBottomColor: "#e5e7eb",
      paddingBottom: 10,
      marginBottom: 10,
    },
    headerLeft: { flexDirection: "column" },
    name: { fontSize: 14, fontWeight: "bold" },
    title: { fontSize: 10, color: "#6b7280" },
    period: {
      fontSize: 10,
      fontWeight: "medium",
      textAlign: "right",
    },
    summaryGrid: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 10,
    },
    summaryItem: {
      width: "32%",
      padding: 8,
      borderWidth: 1,
      borderColor: "#e5e7eb",
      borderRadius: 6,
      backgroundColor: "#fff",
    },
    summaryTitle: { fontSize: 8, color: "#4b5563", marginBottom: 2 },
    summaryValue: { fontSize: 12, fontWeight: "bold" },
    detailSection: {
      padding: 8,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: "#e5e7eb",
      marginBottom: 10,
    },
    detailHeader: {
      fontSize: 10,
      fontWeight: "bold",
      borderBottomWidth: 1,
      borderBottomColor: "#f3f4f6",
      paddingBottom: 4,
      marginBottom: 4,
    },
    listItem: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingVertical: 4,
      borderBottomWidth: 1,
      borderBottomColor: "#f3f4f6",
    },
    listItemLabel: { fontSize: 9, color: "#374151" },
    listItemValue: {
      fontSize: 9,
      fontWeight: "bold",
      width: 60,
      textAlign: "right",
    },
    allowanceColor: { color: "#10b981" },
    deductionColor: { color: "#dc2626" },
    netPayContainer: {
      padding: 10,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: "#9ca3af",
      marginTop: 10,
    },
    netPayRow: {
      flexDirection: "row",
      justifyContent: "space-between",
    },
    netPayLabel: { fontSize: 12, fontWeight: "bold" },
    netPayValue: { fontSize: 18, fontWeight: "bold" },
    periodLabel: {
      fontSize: 10,
      color: "#555",
    },
  });

// -------------------- PDF DOC --------------------
const PayslipPDF = ({ payslip, formatAmount }) => {
  const styles = createStyles();
  if (!payslip) return null;

  const renderPDFListItem = (item, isDeduction, key) => (
    <View style={styles.listItem} key={key}>
      <Text style={styles.listItemLabel}>
        {isDeduction ? "(-) " : "(+) "}
        {item.name}
      </Text>
      <Text
        style={[
          styles.listItemValue,
          isDeduction ? styles.deductionColor : styles.allowanceColor,
        ]}
      >
        {formatAmount(item.amount || 0)}
      </Text>
    </View>
  );

  const allowances = payslip.allowances || [];
  const deductions = payslip.deductions || [];
  const basicSalary = payslip.basicSalary || 0;
  const totals = {
    grossPay: payslip.grossSalary || 0,
    netPay: payslip.netAmount || 0,
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={{ textAlign: "center", marginBottom: 15 }}>
          <Text style={{ fontSize: 18, fontWeight: "bold" }}>Payslip</Text>
          <Text style={{ fontSize: 12, marginTop: 4 }}>
            Greyloops (Pvt. Ltd.)
          </Text>
          <Text style={{ fontSize: 10, marginTop: 2 }}>
            59-B Khayaban-e-Firdausi, Block B Phase 1 Johar Town, Lahore, Punjab
            54000
          </Text>
        </View>

        <View style={styles.payslipContainer}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.name}>{payslip.name}</Text>
              <Text style={styles.title}>{payslip.dept}</Text>
            </View>
            <View style={{ flexDirection: "column", marginTop: 4 }}>
              <View style={{ flexDirection: "row" }}>
                <Text style={[styles.periodLabel, { width: 65 }]}>
                  Salary Cycle:
                </Text>
                <Text style={styles.period}>{payslip.period}</Text>
              </View>

              <View style={{ flexDirection: "row", marginTop: 2 }}>
                <Text style={[styles.periodLabel, { width: 65 }]}>
                  Joining Date:
                </Text>
                <Text style={styles.period}>
                  {new Date(payslip.joiningDate).toLocaleDateString("en-US", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.summaryGrid}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryTitle}>Allowances</Text>
              <Text style={styles.summaryValue}>
                {formatAmount(
                  allowances.reduce((sum, a) => sum + (a.amount || 0), 0)
                )}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryTitle}>Deductions</Text>
              <Text style={styles.summaryValue}>
                {formatAmount(
                  deductions.reduce((sum, a) => sum + (a.amount || 0), 0)
                )}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryTitle}>Gross Pay</Text>
              <Text style={styles.summaryValue}>
                {formatAmount(totals.grossPay)}
              </Text>
            </View>
          </View>

          <View style={styles.detailSection}>
            <Text style={styles.detailHeader}>Basic Salary</Text>
            {renderPDFListItem(
              { name: "Monthly Basic", amount: basicSalary },
              false,
              "basic"
            )}
          </View>

          <View style={styles.detailSection}>
            <Text style={styles.detailHeader}>Additional Allowances</Text>
            {allowances.length > 0 ? (
              allowances.map((item, idx) => renderPDFListItem(item, false, idx))
            ) : (
              <Text>No Allowances</Text>
            )}
          </View>

          <View style={styles.detailSection}>
            <Text style={styles.detailHeader}>Deductions</Text>
            {deductions.length > 0 ? (
              deductions.map((item, idx) => renderPDFListItem(item, true, idx))
            ) : (
              <Text>No Deductions</Text>
            )}
          </View>

          <View style={styles.netPayContainer}>
            <View style={styles.netPayRow}>
              <Text style={styles.netPayLabel}>NET PAY</Text>
              <Text style={styles.netPayValue}>
                {formatAmount(totals.netPay)}
              </Text>
            </View>
          </View>

          <div
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginTop: 40,
              paddingHorizontal: 20,
            }}
          >
            <View>
              <Text style={{ fontSize: 12, textDecoration: "underline" }}>
                Employer Signature
              </Text>
            </View>

            <View>
              <Text style={{ fontSize: 12, textDecoration: "underline" }}>
                Employee Signature
              </Text>
            </View>
          </div>
        </View>
      </Page>
    </Document>
  );
};

// -------------------- PayrollList Component --------------------
export default function PayrollList() {
  const currentYear = new Date().getFullYear();
  // Get current month index (0-11)
  const currentMonthIdx = new Date().getMonth();

  const [year, setYear] = useState(currentYear);
  // Set current month from the months array by default
  const [activeMonth, setActiveMonth] = useState(months[currentMonthIdx]);
  const [search, setSearch] = useState("");
  const [expandedRows, setExpandedRows] = useState({});
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState("");
  const [isClient, setIsClient] = useState(false); 

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7;

  useEffect(() => {
    setIsClient(true);
  }, []);

  const toggleRow = (idx) =>
    setExpandedRows({ ...expandedRows, [idx]: !expandedRows[idx] });

  const yearOptions = Array.from({ length: 10 }, (_, i) => currentYear - i);

  const formatAmount = (amount) => {
    const safeAmount = isFinite(amount) ? amount : 0;
    return safeAmount.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const monthIndex = months.indexOf(activeMonth) + 1;
      const loginID = localStorage.getItem("loginID");
      const role = localStorage.getItem("userRole");
      setUserRole(role);

      const res = await fetch(
        `/api/payroll/generate/invoiceshistory?year=${year}&month=${monthIndex}&loginID=${loginID}&userRole=${role}`
      );
      const data = await res.json();
      setInvoices(data || []);
      setCurrentPage(1); // Reset to first page on new fetch
    } catch (err) {
      console.error("❌ Fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [year, activeMonth]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  // Pagination Logic
  const filteredInvoices = useMemo(() => {
    return invoices
      .filter((inv) => inv.name.toLowerCase().includes(search.toLowerCase()))
      .filter((inv) => inv.period.startsWith(activeMonth));
  }, [invoices, search, activeMonth]);

  const totalPages = Math.ceil(filteredInvoices.length / itemsPerPage);
  const displayedInvoices = filteredInvoices.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleDelete = async (invoiceId) => {
    if (!window.confirm("Are you sure you want to delete this payslip record?")) return;

    try {
      const role = localStorage.getItem("userRole");
      const res = await fetch(`/api/payroll/generate/invoiceshistory?id=${invoiceId}&userRole=${role}`, {
        method: "DELETE",
      });

      if (res.ok) {
        alert("Record deleted successfully");
        fetchInvoices();
      } else {
        const err = await res.json();
        alert(`Error: ${err.error}`);
      }
    } catch (err) {
      console.error("❌ Delete error:", err);
    }
  };

  const handleStatusUpdate = async (invoiceId, newStatus) => {
    try {
      const role = localStorage.getItem("userRole");
      const res = await fetch(`/api/payroll/generate/invoiceshistory`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: invoiceId, status: newStatus, userRole: role }),
      });

      if (res.ok) {
        fetchInvoices();
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (err) {
      console.error("❌ Status update error:", err);
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 md:space-y-8 text-gray-900 bg-[#f9fafb] transition-colors duration-300">
     {/* Stats Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
        {[
          {
            icon: <Calendar size={28} />,
            label: "Total Payslips",
            value: invoices.length,
          },
          {
            icon: <DollarSign size={28} />,
            label: "Total Paid",
            value: formatAmount(
              invoices.reduce((acc, i) => acc + (i.netAmount || 0), 0)
            ),
          },
          
        ].map((card, idx) => (
          <div
            key={idx}
            className="rounded-xl bg-white p-4 sm:p-6 md:p-6 border border-gray-100 shadow-sm flex items-center gap-3 md:gap-4 
              transition transform duration-200 ease-in-out hover:scale-105 hover:shadow-lg hover:-translate-y-1 
              cursor-default select-none" 
          >
            <div className="p-2 sm:p-3 md:p-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white flex items-center justify-center transition-transform duration-300 hover:-translate-y-1 hover:rotate-3">
              {card.icon}
            </div>
            <div>
              <p className="text-xs sm:text-sm md:text-sm text-gray-500">
                {card.label}
              </p>
              <p className="text-xl sm:text-2xl md:text-3xl font-semibold mt-1 tracking-tight text-gray-800">
                {card.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters Section */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-gray-100 shadow-sm flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        <select
          value={year}
          onChange={(e) => setYear(parseInt(e.target.value))}
          className="px-3 sm:px-4 py-1 sm:py-2 rounded-lg border border-gray-300 bg-white text-gray-900 shadow-sm text-sm sm:text-base cursor-pointer"
        >
          {yearOptions.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>

        <div className="flex gap-1 sm:gap-2 flex-wrap w-full sm:w-auto">
          {months.map((m, i) => (
            <button
              key={i}
              onClick={() => {
                setActiveMonth(m);
                setCurrentPage(1); // Reset page on month change
              }}
              className={`cursor-pointer px-3 sm:px-4 py-1 sm:py-1.5 rounded-lg text-xs sm:text-sm font-medium transition transform duration-200 ease-in-out ${
                activeMonth === m
                  ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg scale-105 animate-pulse"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200 hover:scale-105 hover:shadow-md"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="relative flex-1 sm:flex-none w-full sm:w-auto mt-2 sm:mt-0">
          <Search
            className="absolute left-3 top-2.5 text-indigo-600"
            size={18}
          />
          <input
            placeholder="Search..."
            value={search}
            onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1); // Reset page on search
            }}
            className="pl-10 pr-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-900 shadow-sm placeholder-gray-500 w-full sm:w-auto text-sm sm:text-base cursor-text"
          />
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white p-4 sm:p-6 rounded-xl border border-gray-100 shadow-sm ">
        <div className="hidden md:block">
          <table className="w-full table-fixed">
            <thead>
              <tr className="text-xs sm:text-sm md:text-sm text-gray-400 border-b border-gray-200 cursor-default select-none">
                <th className="text-left py-2 sm:py-3 w-1/5">Employee</th>
                <th className="text-left py-2 sm:py-3 w-1/6">Period</th>
                <th className="text-left py-2 sm:py-3 w-1/6">Basic Salary</th>
                <th className="text-left py-2 sm:py-3 w-1/6">Allowances</th>
                <th className="text-left py-2 sm:py-3 w-1/6">Gross</th>
                <th className="text-left py-2 sm:py-3 w-1/6">Deductions</th>
                <th className="text-left py-2 sm:py-3 w-1/6">Net Pay</th>
                <th className="text-left py-2 sm:py-3 w-1/6">Status</th>
                <th className="w-16"></th>
              </tr>
            </thead>
            <tbody>
              {displayedInvoices.map((inv) => (
                  <tr
                    key={inv.id}
                    className="border-b last:border-0 border-gray-100 transition-all duration-300 transform hover:scale-[1.01] hover:shadow-md hover:rounded-xl hover:bg-gradient-to-r hover:from-indigo-50 hover:to-purple-50 text-sm sm:text-base cursor-default select-none"
                  >
                    <td className="py-2 sm:py-4 flex items-center gap-2 sm:gap-3 whitespace-normal">
                      <div className="w-8 sm:w-10 h-8 sm:h-10 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full flex items-center justify-center font-semibold transition transform duration-300 ease-in-out hover:scale-110 hover:shadow-lg hover:from-indigo-500 hover:to-purple-700">
                        {inv.name.split(" ")[0][0]}
                        {inv.name.split(" ")[1]?.[0] || ""}
                      </div>
                      <div className="break-words">
                        <p className="font-medium text-gray-900 text-xs sm:text-sm md:text-sm">
                          {inv.name}
                        </p>
                      </div>
                    </td>
                    <td className="text-gray-700 break-words">{inv.period}</td>
                    <td className="text-gray-700 break-words">
                      {formatAmount(inv.basicSalary)}
                    </td>
                    <td className="text-gray-700 break-words">
                      {formatAmount(inv.totalAllowances)}
                    </td>
                    <td className="font-medium text-gray-900">
                      {formatAmount(inv.grossSalary)}
                    </td>
                    <td className="text-red-500 font-medium">
                      {formatAmount(inv.totalDeductions)}
                    </td>
                    <td className="font-medium text-gray-900">
                      {formatAmount(inv.netAmount)}
                    </td>
                    <td>
                      {/* --- UPDATED STATUS LOGIC --- */}
                      <select
                        value={inv.status}
                        disabled={userRole !== "Super Admin" && inv.status !== "Paid"}
                        onChange={(e) => handleStatusUpdate(inv.id, e.target.value)}
                        className={`px-2 py-1 rounded-full text-[10px] sm:text-xs font-medium border-none focus:ring-0 ${
                          inv.status === "Paid" ? "bg-green-100 text-green-700" : 
                          inv.status === "Received" ? "bg-blue-100 text-blue-700" : 
                          "bg-amber-100 text-amber-700"
                        } ${userRole !== "Super Admin" && inv.status !== "Paid" ? "cursor-not-allowed opacity-70" : "cursor-pointer"}`}
                      >
                        <option value={inv.status} disabled>{inv.status}</option>

                        {userRole === "Super Admin" ? (
                          <>
                            <option value="Generated">Generated</option>
                            <option value="Paid">Paid</option>
                            <option value="Received">Received</option>
                          </>
                        ) : (
                          inv.status === "Paid" && <option value="Received">Received</option>
                        )}
                      </select>
                    </td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-4"> 
                        {isClient && (
                          (userRole === "Super Admin" || inv.status === "Paid" || inv.status === "Received") ? (
                            <PDFDownloadLink
                              document={
                                <PayslipPDF
                                  payslip={inv}
                                  formatAmount={formatAmount}
                                />
                              }
                              fileName={`${inv.name}-Payslip.pdf`}
                            >
                              {({ loading }) => (
                                <button className="text-indigo-600 hover:text-indigo-800 transition transform duration-200 hover:scale-110 hover:-translate-y-1 cursor-pointer">
                                  <Download size={18} />
                                </button>
                              )}
                            </PDFDownloadLink>
                          ) : (
                            <div className="text-gray-300 cursor-not-allowed group relative">
                              <Lock size={18} />
                              <span className="absolute bottom-full right-0 mb-2 hidden group-hover:block bg-gray-800 text-white text-[10px] py-1 px-2 rounded whitespace-nowrap">
                                Locked until Paid
                              </span>
                            </div>
                          )
                        )}

                        {userRole === "Super Admin" && (
                          <button
                            onClick={() => handleDelete(inv.id)}
                            className="text-red-500 hover:text-red-700 transition transform duration-200 hover:scale-110 cursor-pointer"
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* Mobile View with Pagination Applied */}
        <div className="md:hidden flex flex-col gap-4">
          {displayedInvoices.map((inv, idx) => (
              <div
                key={inv.id}
                className="bg-white border border-gray-100 rounded-xl shadow-sm p-3 flex flex-col gap-2 transition hover:shadow-md"
              >
                <div
                  className="flex justify-between items-center cursor-pointer"
                  onClick={() => toggleRow(idx)}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full flex items-center justify-center font-semibold">
                      {inv.name.split(" ")[0][0]}
                      {inv.name.split(" ")[1]?.[0] || ""}
                    </div>
                    <div className="break-words">
                      <p className="font-medium text-gray-900">{inv.name}</p>
                    </div>
                  </div>
                  <div className="text-indigo-600">
                    {expandedRows[idx] ? (
                      <ChevronUp size={18} />
                    ) : (
                      <ChevronDown size={18} />
                    )}
                  </div>
                </div>
                {expandedRows[idx] && (
                  <div className="mt-2 space-y-1 text-sm text-gray-700">
                    <p><span className="font-medium">Period:</span> {inv.period}</p>
                    <p><span className="font-medium">Basic Salary:</span> {formatAmount(inv.basicSalary)}</p>
                    <p><span className="font-medium">Allowances:</span> {formatAmount(inv.totalAllowances)}</p>
                    <p><span className="font-medium">Gross:</span> {formatAmount(inv.grossSalary)}</p>
                    <p><span className="font-medium text-red-500">Deductions:</span> {formatAmount(inv.totalDeductions)}</p>
                    <p><span className="font-medium">Net Pay:</span> {formatAmount(inv.netAmount)}</p>
                    <p>
                       <select
                        value={inv.status}
                        disabled={userRole !== "Super Admin" && inv.status !== "Paid"}
                        onChange={(e) => handleStatusUpdate(inv.id, e.target.value)}
                        className={`px-2 py-1 rounded-full text-[10px] font-medium border-none ${
                          inv.status === "Paid" ? "bg-green-100 text-green-700" : 
                          inv.status === "Received" ? "bg-blue-100 text-blue-700" : 
                          "bg-amber-100 text-amber-700"
                        } ${userRole !== "Super Admin" && inv.status !== "Paid" ? "cursor-not-allowed opacity-70" : "cursor-pointer"}`}
                      >
                        <option value={inv.status} disabled>{inv.status}</option>
                        {userRole === "Super Admin" ? (
                          <>
                            <option value="Generated">Generated</option>
                            <option value="Paid">Paid</option>
                            <option value="Received">Received</option>
                          </>
                        ) : (
                          inv.status === "Paid" && <option value="Received">Received</option>
                        )}
                      </select>
                    </p>
                    <div className="flex justify-end gap-6 mt-1"> 
                      {isClient && (
                         (userRole === "Super Admin" || inv.status === "Paid" || inv.status === "Received") ? (
                        <PDFDownloadLink
                          document={<PayslipPDF payslip={inv} formatAmount={formatAmount} />}
                          fileName={`${inv.name}-Payslip.pdf`}
                        >
                          {() => (
                            <button className="text-indigo-600">
                              <Download size={20} />
                            </button>
                          )}
                        </PDFDownloadLink>
                         ) : (
                          <Lock size={20} className="text-gray-300" />
                         )
                      )}
                      {userRole === "Super Admin" && (
                        <button onClick={() => handleDelete(inv.id)} className="text-red-500">
                          <Trash2 size={20} />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
        </div>

        {/* PAGINATION CONTROLS */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-4 border-t border-gray-100">
          <p className="text-xs sm:text-sm text-gray-500">
            Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to{" "}
            <span className="font-medium">
              {Math.min(currentPage * itemsPerPage, filteredInvoices.length)}
            </span>{" "}
            of <span className="font-medium">{filteredInvoices.length}</span> Payslips
          </p>

          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => prev - 1)}
                className="p-2 rounded-lg border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
              
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                      currentPage === page
                        ? "bg-indigo-600 text-white"
                        : "hover:bg-gray-100 text-gray-600"
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>

              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((prev) => prev + 1)}
                className="p-2 rounded-lg border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}