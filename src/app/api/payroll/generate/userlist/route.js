// api/payroll/generate/userlist/route.js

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

    // Aggregate payroll setup with monthly override
    const results = await mongoose.connection
      .collection("payrollsetup")
      .aggregate([
        // 1️⃣ Join user info
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: "$user" },
        { $match: { "user.isActive": true } },

        // 2️⃣ Join monthly override if exists
        {
          $lookup: {
            from: "payrollmonthlysetup",
            let: { uId: "$userId", y: year, m: month },
            pipeline: [
              {
                $addFields: {
                  mm: { $month: "$setupdate" },
                  yy: { $year: "$setupdate" },
                },
              },
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ["$userId", "$$uId"] },
                      { $eq: ["$yy", "$$y"] },
                      { $eq: ["$mm", "$$m"] },
                    ],
                  },
                },
              },
            ],
            as: "pmonth",
          },
        },
        { $unwind: { path: "$pmonth", preserveNullAndEmptyArrays: true } },

        // 3️⃣ Project final output with arrays
        {
          $project: {
            id: "$user._id",
            name: { $concat: ["$user.firstName", " ", "$user.lastName"] },
            title: "$user.jd",
            joiningDate: "$user.joiningDate",

            basicMonthly: {
              $ifNull: ["$pmonth.basicSalary", "$basicSalary"],
            },

            allowances: {
              $ifNull: ["$pmonth.allowances", "$allowances"],
            },

            deductions: {
              $ifNull: ["$pmonth.deductions", "$deductions"],
            },

            grossPay: {
              $ifNull: ["$pmonth.grossSalary", "$grossSalary"],
            },

            netPay: {
              $ifNull: ["$pmonth.netAmount", "$netAmount"],
            },
          },
        },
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
