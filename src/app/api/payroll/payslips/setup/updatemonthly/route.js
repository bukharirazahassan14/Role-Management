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
      month, // coming as 1–12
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
    // FIXED: Correct month indexing
    // month comes as 1–12 → convert to JS month (0–11)
    // ================================
    const jsMonth = month - 1;

    // Store setupdate with today's date
    const pkDate = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Karachi" })
    );
    const today = pkDate.getDate(); // current day in Pakistan

    const setupdate = new Date(year, jsMonth, today);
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
      updatedAt: new Date(),
    };

    const collection = mongoose.connection.collection("payrollmonthlysetup");

    // ================================
    // FIXED: Correct month range for lookup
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
        createdAt: new Date(),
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
