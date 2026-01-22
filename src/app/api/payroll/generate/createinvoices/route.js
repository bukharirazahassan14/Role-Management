// api/payroll/generate/createinvoices/route.js
import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";
import { ObjectId } from "mongodb";

export async function POST(req) {
  try {
    await connectToDB();

    const body = await req.json();

    const {
      userId,
      month,
      year,
      basicSalary,
      allowances = [],
      deductions = [],
      attendanceDeductions = 0,
    } = body;

    // ----------------------------------------------
    // VALIDATION
    // ----------------------------------------------
    if (!userId)
      return Response.json({ error: "userId is required" }, { status: 400 });

    if (!month)
      return Response.json({ error: "month is required" }, { status: 400 });

    if (!year)
      return Response.json({ error: "year is required" }, { status: 400 });

    if (basicSalary === undefined || basicSalary === null)
      return Response.json({ error: "basicSalary is required" }, { status: 400 });

    const userObjectId = new ObjectId(userId);

    // ----------------------------------------------
    // MAP ALLOWANCES + DEDUCTIONS
    // ----------------------------------------------
    const mappedAllowances = Array.isArray(allowances)
      ? allowances.map(a => ({
          _id: a._id ? new ObjectId(a._id) : new ObjectId(),
          name: a.name,
          amount: Number(a.amount) || 0,
        }))
      : [];

    const mappedDeductions = Array.isArray(deductions)
      ? deductions.map(d => ({
          _id: d._id ? new ObjectId(d._id) : new ObjectId(),
          name: d.name,
          amount: Number(d.amount) || 0,
        }))
      : [];

    // ----------------------------------------------
    // CALCULATIONS
    // ----------------------------------------------
    const basicSalaryNum = Number(basicSalary) || 0;
    const attendanceDeductionNum = Number(attendanceDeductions) || 0;

    const totalAllowances = mappedAllowances.reduce(
      (sum, a) => sum + (Number(a.amount) || 0),
      0
    );

    const totalDeductions = mappedDeductions.reduce(
      (sum, d) => sum + (Number(d.amount) || 0),
      0
    );

    const grossSalary = basicSalaryNum + totalAllowances;
    const netAmount =
      grossSalary - totalDeductions - attendanceDeductionNum;

    // ----------------------------------------------
    // COLLECTION
    // ----------------------------------------------
    const db = mongoose.connection;
    const invoiceCollection = db.collection("payslipInvoices");

    // ----------------------------------------------
    // CHECK IF ALREADY EXISTS FOR THIS USER + MONTH + YEAR
    // ----------------------------------------------
    const existingInvoice = await invoiceCollection.findOne({
      userId: userObjectId,
      month,
      year,
    });

    // ----------------------------------------------
    // UPDATE EXISTING
    // ----------------------------------------------
    if (existingInvoice) {
      const updated = await invoiceCollection.updateOne(
        { userId: userObjectId, month, year },
        {
          $set: {
            basicSalary: basicSalaryNum,
            allowances: mappedAllowances,
            deductions: mappedDeductions,
            attendanceDeductions: attendanceDeductionNum,
            totalAllowances,
            totalDeductions,
            grossSalary,
            netAmount,
            updatedAt: new Date(),
          },
        }
      );

      return Response.json(
        {
          message: "Payslip invoice updated successfully",
          modifiedCount: updated.modifiedCount,
        },
        { status: 200 }
      );
    }

    // ----------------------------------------------
    // INSERT NEW
    // ----------------------------------------------
    const inserted = await invoiceCollection.insertOne({
      userId: userObjectId,
      month,
      year,
      basicSalary: basicSalaryNum,
      allowances: mappedAllowances,
      deductions: mappedDeductions,
      attendanceDeductions: attendanceDeductionNum,
      totalAllowances,
      totalDeductions,
      grossSalary,
      netAmount,
      status:'Generated',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return Response.json(
      {
        message: "Payslip invoice created successfully",
        insertedId: inserted.insertedId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Payslip Invoice API Error:", error);
    return Response.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
