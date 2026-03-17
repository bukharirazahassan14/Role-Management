// api/leavebalance/customize/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    await connectToDB();
    const db = mongoose.connection.db;
    const leaveBalanceCollection = db.collection("leavebalance");

    // ✅ Get current year
    const currentYear = new Date().getFullYear().toString();

    // 1️⃣ Get employeeId from query params
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");

    if (!employeeId || employeeId === "undefined") {
      return new Response(
        JSON.stringify({ success: false, error: "Valid employeeId is required" }),
        { status: 400 }
      );
    }

    // 2️⃣ Aggregation
    const history = await leaveBalanceCollection.aggregate([
      {
        // ✅ Match employee AND current cycle year
        $match: { 
          employeeId: employeeId,
          cycle: currentYear
        }
      },
      {
        $addFields: {
          leavePolicyObjectId: { $toObjectId: "$leavePolicyId" }
        }
      },
      {
        $lookup: {
          from: "leavepolicies",
          localField: "leavePolicyObjectId",
          foreignField: "_id",
          as: "policy"
        }
      },
      { $unwind: "$policy" },
      {
        $project: {
          _id: { $toString: "$_id" }, 
          leavePolicyId: 1,
          name: "$policy.name",
          date: {
            $dateToString: {
              format: "%d %b %Y", 
              date: "$createdAt",
              timezone: "Asia/Karachi"
            }
          },
          balance: "$currentBalance",
          
          // 🔥 NEW: Logic for Expiration Date
          expirationDate: {
            $cond: {
              if: { $ne: ["$policy.expirationDate", null] },
              then: "$policy.expirationDate",
              else: {
                $cond: {
                  if: { $eq: ["$policy.resetConfiguration.isEnabled", true] },
                  then: "$policy.resetConfiguration.resetDate",
                  else: null
                }
              }
            }
          }
        }
      },
      {
        $sort: { createdAt: 1 }
      }
    ]).toArray();

    // 3️⃣ Return response
    return new Response(
      JSON.stringify({ success: true, data: history }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );

  } catch (err) {
    console.error("Leave History Aggregation Error:", err);
    return new Response(
      JSON.stringify({
        success: false,
        error: "Failed to fetch leave history",
        details: err.message
      }),
      { status: 500 }
    );
  }
}