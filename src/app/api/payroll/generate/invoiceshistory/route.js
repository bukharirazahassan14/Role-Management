//api/payroll/generate/invoiceshistory/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

// --- GET Method (Existing with slight ID fix) ---
export async function GET(req) {
  try {
    await connectToDB();

    const { searchParams } = new URL(req.url);
    const year = parseInt(searchParams.get("year"));
    const month = parseInt(searchParams.get("month"));
    const loginID = searchParams.get("loginID");
    const userRole = searchParams.get("userRole");

    if (!year || !month) {
      return new Response(
        JSON.stringify({ error: "year and month are required parameters" }),
        { status: 400 }
      );
    }

    let matchFilter = { year, month };

    if (userRole !== "Super Admin") {
      if (!loginID) {
        return new Response(
          JSON.stringify({ error: "Unauthorized: loginID missing" }),
          { status: 401 }
        );
      }
      matchFilter.userId = new mongoose.Types.ObjectId(loginID);
    }

    const results = await mongoose.connection
      .collection("payslipInvoices")
      .aggregate([
        { $match: matchFilter },
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: "$user" },
        {
          $project: {
            id: "$_id",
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
            status: 1, // Directly use the status field from your document (e.g., "Generated")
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
          }
        }
      ])
      .toArray();

    return new Response(JSON.stringify(results), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}

// --- DELETE Method (New) ---
export async function DELETE(req) {
  try {
    await connectToDB();

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const userRole = searchParams.get("userRole");

    // Strictly restrict deletion to Super Admin
    if (userRole !== "Super Admin") {
      return new Response(
        JSON.stringify({ error: "Unauthorized: Only Super Admin can delete records" }),
        { status: 403 }
      );
    }

    if (!id) {
      return new Response(
        JSON.stringify({ error: "Invoice ID is required" }),
        { status: 400 }
      );
    }

    const result = await mongoose.connection
      .collection("payslipInvoices")
      .deleteOne({ _id: new mongoose.Types.ObjectId(id) });

    if (result.deletedCount === 0) {
      return new Response(JSON.stringify({ error: "Record not found" }), { status: 404 });
    }

    return new Response(JSON.stringify({ message: "Record deleted successfully" }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    await connectToDB();
    const { id, status, userRole } = await req.json();

    if (!id || !status) {
      return new Response(JSON.stringify({ error: "Missing data" }), { status: 400 });
    }

    // Security check: Ensure roles can only set allowed statuses
    if (userRole !== "Super Admin" && status !== "Received") {
      return new Response(JSON.stringify({ error: "Unauthorized status change" }), { status: 403 });
    }

    const result = await mongoose.connection
      .collection("payslipInvoices")
      .updateOne(
        { _id: new mongoose.Types.ObjectId(id) },
        { $set: { status: status, updatedAt: new Date() } }
      );

    return new Response(JSON.stringify({ message: "Status updated" }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}