"use client";

import { FileText, User, MinusCircle, Plus, CheckCircle } from "lucide-react";
import {
  PDFDownloadLink,
  Document,
  Page,
  View,
  Text,
  StyleSheet,
} from "@react-pdf/renderer";
import { useState, useEffect } from "react"; // <-- Import useState and useEffect

// -------------------- Payslip List Item --------------------
const PayslipListItem = ({ item, isDeduction, formatCurrency }) => {
  const amountDisplay = formatCurrency(item.amount || 0);
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-gray-100 last:border-b-0 px-1 hover:bg-gray-50 rounded transition-all">
      <div className="flex items-center space-x-2">
        {isDeduction ? (
          <MinusCircle className="w-4 h-4 text-red-500" />
        ) : (
          <CheckCircle className="w-4 h-4 text-green-500" />
        )}
        <span className="font-medium text-gray-800 text-sm">{item.name}</span>
      </div>
      <span
        className={`text-sm font-semibold ${
          isDeduction ? "text-red-600" : "text-gray-900"
        } w-24 text-right`}
      >
        {amountDisplay}
      </span>
    </div>
  );
};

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
const PayslipPDF = ({ payslips, formatCurrency, calculateTotals }) => {
  const styles = createStyles();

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
        {formatCurrency(item.amount || 0)}
      </Text>
    </View>
  );

  return (
    <Document>
      {payslips.map((payslip, idx) => {
        const totals = calculateTotals(payslip);

        const basicSalaryItem = payslip.earnings?.find(
          (e) => e.name === "Basic Salary"
        ) || {
          amount: 0,
        };

        const allowances = Array.isArray(payslip.allowances)
          ? payslip.allowances
          : [];

        const deductions = Array.isArray(payslip.deductions)
          ? payslip.deductions
          : [];

        return (
          <Page key={idx} size="A4" style={styles.page}>
            {/* 🔥 Company Header */}
            <View style={{ textAlign: "center", marginBottom: 15 }}>
              <Text style={{ fontSize: 18, fontWeight: "bold" }}>Payslip</Text>
              <Text style={{ fontSize: 12, marginTop: 4 }}>
                Greyloops (Pvt. Ltd.)
              </Text>
              <Text style={{ fontSize: 10, marginTop: 2 }}>
                59-B Khayaban-e-Firdausi, Block B Phase 1 Johar Town, Lahore,
                Punjab 54000
              </Text>
            </View>

            <View style={styles.payslipContainer}>
              {/* HEADER */}
              <View style={styles.header}>
                <View style={styles.headerLeft}>
                  <Text style={styles.name}>{payslip.name}</Text>
                  <Text style={styles.title}>{payslip.title}</Text>
                </View>
                <View style={{ flexDirection: "column", marginTop: 4 }}>
                  {/* Paid Period */}
                  <View style={{ flexDirection: "row" }}>
                    <Text style={[styles.periodLabel, { width: 65 }]}>
                      Salary Cycle:
                    </Text>
                    <Text style={styles.period}>{payslip.period}</Text>
                  </View>

                  {/* Joining Date */}
                  <View style={{ flexDirection: "row", marginTop: 2 }}>
                    <Text style={[styles.periodLabel, { width: 65 }]}>
                      Joining Date:
                    </Text>
                    <Text style={styles.period}>
                      {new Date(payslip.joiningDate).toLocaleDateString(
                        "en-US",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        }
                      )}
                    </Text>
                  </View>
                </View>
              </View>

              {/* SUMMARY */}
              <View style={styles.summaryGrid}>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryTitle}>Allowances</Text>
                  <Text style={styles.summaryValue}>
                    {formatCurrency(
                      allowances.reduce((sum, a) => sum + (a.amount || 0), 0)
                    )}
                  </Text>
                </View>

                <View style={styles.summaryItem}>
                  <Text style={styles.summaryTitle}>Deductions</Text>
                  <Text style={styles.summaryValue}>
                    {formatCurrency(
                      deductions.reduce((sum, a) => sum + (a.amount || 0), 0)
                    )}
                  </Text>
                </View>

                <View style={styles.summaryItem}>
                  <Text style={styles.summaryTitle}>Gross Pay</Text>
                  <Text style={styles.summaryValue}>
                    {formatCurrency(totals.grossPay)}
                  </Text>
                </View>
              </View>

              {/* BASIC SALARY */}
              <View style={styles.detailSection}>
                <Text style={styles.detailHeader}>Basic Salary</Text>
                {renderPDFListItem(
                  { name: "Monthly Basic", amount: basicSalaryItem.amount },
                  false,
                  "basic"
                )}
              </View>

              {/* ALLOWANCES */}
              <View style={styles.detailSection}>
                <Text style={styles.detailHeader}>Additional Allowances</Text>

                {allowances.length > 0 ? (
                  allowances.map((item, idx2) =>
                    renderPDFListItem(item, false, idx2)
                  )
                ) : (
                  <Text>No Allowances</Text>
                )}
              </View>

              {/* DEDUCTIONS */}
              <View style={styles.detailSection}>
                <Text style={styles.detailHeader}>Deductions</Text>

                {deductions.length > 0 ? (
                  deductions.map((item, idx2) =>
                    renderPDFListItem(item, true, idx2)
                  )
                ) : (
                  <Text>No Deductions</Text>
                )}
              </View>

              {/* NET PAY */}
              <View style={styles.netPayContainer}>
                <View style={styles.netPayRow}>
                  <Text style={styles.netPayLabel}>NET PAY</Text>
                  <Text style={styles.netPayValue}>
                    {formatCurrency(totals.netPay)}
                  </Text>
                </View>
              </View>
            </View>

            {/* SIGNATURES SECTION */}
            <View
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
            </View>
          </Page>
        );
      })}
    </Document>
  );
};

// -------------------- PREVIEW --------------------
export default function PayslipPreview({
  payslip,
  formatCurrency,
  calculateTotals,
}) {
  const [isClient, setIsClient] = useState(false); // State to track mounting

  useEffect(() => {
    setIsClient(true); // Set state to true after component mounts on client
  }, []);

  if (!payslip || (Array.isArray(payslip) && payslip.length === 0)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] bg-white border border-gray-200 rounded-xl p-10 text-center">
        <FileText className="h-12 w-12 text-gray-400 mb-3" />
        <p className="text-lg font-semibold text-gray-700">No Payslips yet</p>
        <p className="text-gray-500 text-sm mt-1">
          Select employees and click &quot;Generate Payslips&quot;.
        </p>
      </div>
    );
  }

  const payslipsArray = Array.isArray(payslip) ? payslip : [payslip];

  return (
    <div className="flex flex-col gap-6">
      {/* ALL PREVIEW CARDS */}
      {payslipsArray.map((p, idx) => {
        const totals = calculateTotals(p);
        const basicSalaryItem = p.earnings?.find(
          (e) => e.name === "Basic Salary"
        ) || { amount: 0 };

        const allowances = Array.isArray(p.allowances) ? p.allowances : [];

        const deductions = Array.isArray(p.deductions) ? p.deductions : [];

        return (
          <div
            key={idx}
            className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm"
          >
            {/* HEADER */}
            <div className="flex justify-between items-center border-b border-gray-200 pb-3 mb-3">
              <div className="flex items-center space-x-3">
                <User className="h-6 w-6 text-gray-600" />
                <div>
                  <p className="text-lg font-bold text-gray-900">{p.name}</p>
                  <p className="text-sm text-gray-500">{p.title}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-gray-700">{p.period}</p>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-gray-200 text-gray-700">
                  Generated
                </span>
              </div>
            </div>

            {/* SUMMARY */}
            <div className="grid grid-cols-3 gap-3 mb-3">
              <div className="p-3 rounded-lg border border-gray-200 bg-white">
                <p className="text-xs text-gray-600 font-medium">Allowances</p>
                <p className="text-lg font-semibold text-gray-900">
                  {formatCurrency(
                    allowances.reduce((s, a) => s + (a.amount || 0), 0)
                  )}
                </p>
              </div>

              <div className="p-3 rounded-lg border border-gray-200 bg-white">
                <p className="text-xs text-gray-600 font-medium">Deductions</p>
                <p className="text-lg font-semibold text-gray-900">
                  {formatCurrency(
                    deductions.reduce((s, a) => s + (a.amount || 0), 0)
                  )}
                </p>
              </div>

              <div className="p-3 rounded-lg border border-gray-200 bg-white">
                <p className="text-xs text-gray-600 font-medium">Gross Pay</p>
                <p className="text-lg font-semibold text-gray-900">
                  {formatCurrency(totals.grossPay)}
                </p>
              </div>
            </div>

            {/* BASIC SALARY */}
            <div className="p-3 rounded-lg border border-gray-200 bg-white mb-3">
              <h4 className="text-sm font-semibold text-gray-800 mb-2 border-b pb-1">
                Basic Salary
              </h4>
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700 text-sm">
                  Monthly Basic
                </span>
                <span className="text-lg font-bold text-gray-900">
                  {formatCurrency(basicSalaryItem.amount)}
                </span>
              </div>
            </div>

            {/* ALLOWANCES */}
            <div className="p-3 rounded-lg border border-gray-200 bg-white mb-3">
              <h4 className="flex items-center text-sm font-semibold text-gray-800 mb-2 border-b pb-1">
                <Plus className="h-4 w-4 mr-2" /> Additional Allowances
              </h4>
              <div className="divide-y divide-gray-100">
                {allowances.length > 0 ? (
                  allowances.map((item, idx2) => (
                    <PayslipListItem
                      key={idx2}
                      item={item}
                      isDeduction={false}
                      formatCurrency={formatCurrency}
                    />
                  ))
                ) : (
                  <p className="text-gray-400 text-sm py-1">No allowances</p>
                )}
              </div>
            </div>

            {/* DEDUCTIONS */}
            <div className="p-3 rounded-lg border border-gray-200 bg-white mb-3">
              <h4 className="flex items-center text-sm font-semibold text-gray-800 mb-2 border-b pb-1">
                <MinusCircle className="h-4 w-4 mr-2" /> Deductions
              </h4>
              <div className="divide-y divide-gray-100">
                {deductions.length > 0 ? (
                  deductions.map((item, idx2) => (
                    <PayslipListItem
                      key={idx2}
                      item={item}
                      isDeduction={true}
                      formatCurrency={formatCurrency}
                    />
                  ))
                ) : (
                  <p className="text-gray-400 text-sm py-1">No deductions</p>
                )}
              </div>
            </div>

            {/* NET PAY */}
            <div className="p-4 rounded-lg border border-gray-300 bg-white mb-3">
              <div className="flex justify-between items-center">
                <span className="text-lg font-bold text-gray-900">NET PAY</span>
                <span className="text-2xl font-extrabold text-gray-900">
                  {formatCurrency(totals.netPay)}
                </span>
              </div>
            </div>
          </div>
        );
      })}

      {/* DOWNLOAD BUTTON (FIXED) */}
      {/* Only render PDFDownloadLink if the component is mounted on the client */}
      {payslipsArray.length > 0 && isClient && (
        <div className="mt-6">
          <PDFDownloadLink
            document={
              <PayslipPDF
                payslips={payslipsArray}
                formatCurrency={formatCurrency}
                calculateTotals={calculateTotals}
              />
            }
            fileName="Payslips.pdf"
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white font-semibold rounded-md hover:bg-indigo-700 transition-all"
          >
            {({ loading }) => (loading ? "Preparing PDF..." : "Download PDF")}
          </PDFDownloadLink>
        </div>
      )}
      {/* Show a placeholder or loading state if not yet client-mounted */}
      {payslipsArray.length > 0 && !isClient && (
        <div className="mt-6 w-full px-4 py-2 bg-gray-200 text-gray-600 font-semibold rounded-md text-center">
          Loading PDF Button...
        </div>
      )}
    </div>
  );
}
