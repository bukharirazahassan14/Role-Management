// src/app/api/monthly-leaves/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    await connectToDB();
    const db = mongoose.connection.db;

    const { searchParams } = new URL(req.url);
    const year = searchParams.get("year");
    const month = searchParams.get("month");

    if (!year || !month) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Year and month are required",
        }),
        { status: 400 }
      );
    }

    const selectedYear = parseInt(year);
    const selectedMonth = parseInt(month);

    const data = await db.collection("leaverequests").aggregate([

      // ✅ Filter by year & month
      {
        $match: {
          $expr: {
            $and: [
              { $eq: [{ $year: "$appliedAt" }, selectedYear] },
              { $eq: [{ $month: "$appliedAt" }, selectedMonth] }
            ]
          }
        }
      },

      // ✅ Convert IDs to ObjectId for joins
      {
        $addFields: {
          employeeObjId: { $toObjectId: "$employeeId" },
          policyObjId: { $toObjectId: "$leavePolicyId" }
        }
      },

      // ✅ Join Users
      {
        $lookup: {
          from: "users",
          localField: "employeeObjId",
          foreignField: "_id",
          as: "user"
        }
      },
      { $unwind: "$user" },

      // ✅ Join Leave Policies
      {
        $lookup: {
          from: "leavepolicies",
          localField: "policyObjId",
          foreignField: "_id",
          as: "policy"
        }
      },
      { $unwind: "$policy" },

      // ✅ Join Leave Balance
      {
        $lookup: {
          from: "leavebalance",
          let: {
            empId: "$employeeId",
            policyId: "$leavePolicyId"
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$employeeId", "$$empId"] },
                    { $eq: ["$leavePolicyId", "$$policyId"] },
                    { $eq: ["$cycle", selectedYear.toString()] }
                  ]
                }
              }
            }
          ],
          as: "balance"
        }
      },
      {
        $unwind: {
          path: "$balance",
          preserveNullAndEmptyArrays: true
        }
      },

      // ✅ Final projection
      {
        $project: {
          _id: 0,

          id: { $toString: "$_id" },

          // ✅ Added userId from users collection
          userId: { $toString: "$user._id" },
          leavePolicyId: 1,

          name: { $concat: ["$user.firstName", " ", "$user.lastName"] },
          jd: "$user.jd",

          from: {
            $dateToString: { format: "%Y-%m-%d", date: "$fromDate" }
          },
          to: {
            $dateToString: { format: "%Y-%m-%d", date: "$toDate" }
          },
          appliedAt: {
            $dateToString: { format: "%Y-%m-%d", date: "$appliedAt" }
          },

         duration: "$totalDays",

          time: {
            $concat: [
              { $toString: { $multiply: ["$totalDays", 24] } },
              "h"
            ]
          },

          status: 1,
          reason: 1,
          leaveType: "$policy.name",

          remainingBalance: {
            $ifNull: ["$balance.currentBalance", 0]
          }
        }
      },

      { $sort: { appliedAt: -1 } }

    ]).toArray();

    return new Response(
      JSON.stringify({
        success: true,
        data
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" }
      }
    );

  } catch (error) {
    console.error("Monthly Leave Fetch Error:", error);

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      { status: 500 }
    );
  }
}