//api/payroll/generate/invoiceshistory/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    await connectToDB();

    // Get year + month from query parameters
    const { searchParams } = new URL(req.url);
    const year = parseInt(searchParams.get("year"));
    const month = parseInt(searchParams.get("month"));

    if (!year || !month) {
      return new Response(
        JSON.stringify({ error: "year and month are required parameters" }),
        { status: 400 }
      );
    }

    // Aggregate payslipInvoices for the given month/year
    const results = await mongoose.connection
      .collection("payslipInvoices")
      .aggregate([
        {
          $match: {
            year: year,
            month: month,
          },
        },
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: "$user" },

        // Project output like PayrollList
        {
          $project: {
            _id: 0,
            name: { $concat: ["$user.firstName", " ", "$user.lastName"] },
            dept: "$user.jd",
            joiningDate: "$user.joiningDate",
            period: {
              $concat: [
                {
                  $arrayElemAt: [
                    ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
                    { $subtract: ["$month", 1] }
                  ]
                },
                " ",
                { $toString: "$year" }
              ]
            },
            gross: "$grossSalary",
            deductions: "$totalDeductions",
            net: "$netAmount",
            status: {
              $cond: [{ $gt: ["$netAmount", 0] }, "Paid", "Unpaid"]
            },

            // include all other fields if needed
            userId: 1,
            month: 1,
            year: 1,
            basicSalary: 1,
            allowances: 1,
            deductions: 1,
            attendanceDeductions: 1,
            totalAllowances: 1,
            totalDeductions: 1,
            grossSalary: 1,
            netAmount: 1,
            createdAt: 1,
            updatedAt: 1
          }
        }
      ])
      .toArray();

    return new Response(JSON.stringify(results), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("❌ API Error:", err);

    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}
