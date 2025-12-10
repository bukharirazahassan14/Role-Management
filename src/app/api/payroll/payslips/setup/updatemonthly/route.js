// api/payroll/payslips/setup/updatemonthly/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    await connectToDB();

    const body = await req.json();

    const {
      userId,
      year,
      month, // coming as 0–11 from UI: 0=Jan, 11=Dec
      basicSalary,
      allowances = [],
      deductions = [],
    } = body;

    // ========== VALIDATION ==========
    if (!userId) {
      return new Response(JSON.stringify({ error: "userId is required" }), {
        status: 400,
      });
    }
    if (typeof year !== "number" || typeof month !== "number") {
      return new Response(
        JSON.stringify({ error: "year and month must be numeric" }),
        { status: 400 }
      );
    }
    if (typeof basicSalary !== "number") {
      return new Response(
        JSON.stringify({ error: "basicSalary must be numeric" }),
        { status: 400 }
      );
    }

    // Convert userId
    const objectId = new mongoose.Types.ObjectId(userId);

    // ================================
    // Month from UI is 0-based (0=Jan), so use directly
    // ================================
    const jsMonth = month;

    // ========== Get current date in Pakistan ==========
    const nowPK = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Karachi" })
    );

    // Set setupdate to current PK date, but month comes from parameter
    const setupdate = new Date(
      nowPK.getFullYear(),
      jsMonth,
      nowPK.getDate(),
      nowPK.getHours(),
      nowPK.getMinutes(),
      nowPK.getSeconds(),
      nowPK.getMilliseconds()
    );

    // Calculate totals
    const totalAllowances = allowances.reduce(
      (sum, item) => sum + (item.amount || 0),
      0
    );
    const totalDeductions = deductions.reduce(
      (sum, item) => sum + (item.amount || 0),
      0
    );
    const grossSalary = basicSalary + totalAllowances;
    const netAmount = grossSalary - totalDeductions;

    // Prepare document
    const payrollDoc = {
      userId: objectId,
      setupdate,
      basicSalary,
      allowances: allowances.map((a) => ({
        id: a.id || new mongoose.Types.ObjectId(),
        name: a.name,
        amount: a.amount,
      })),
      deductions: deductions.map((d) => ({
        id: d.id || new mongoose.Types.ObjectId(),
        name: d.name,
        amount: d.amount,
      })),
      grossSalary,
      netAmount,
      updatedAt: setupdate, // match setupdate exactly
    };

    const collection = mongoose.connection.collection("payrollmonthlysetup");

    // ================================
    // Lookup: start and end of the month
    // ================================
    const startDate = new Date(year, jsMonth, 1);
    const endDate = new Date(year, jsMonth + 1, 1);

    // CHECK EXISTING RECORD
    const existing = await collection.findOne({
      userId: objectId,
      setupdate: { $gte: startDate, $lt: endDate },
    });

    let result;

    if (existing) {
      // UPDATE EXISTING
      result = await collection.updateOne(
        { _id: existing._id },
        { $set: payrollDoc }
      );
    } else {
      // INSERT NEW
      result = await collection.insertOne({
        ...payrollDoc,
        createdAt: setupdate,
      });
    }

    return new Response(JSON.stringify({ success: true, result }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("❌ Save Payroll API Error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}
