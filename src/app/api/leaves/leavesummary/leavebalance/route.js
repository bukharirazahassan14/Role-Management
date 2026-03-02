// src/app/api/leaves/leavesummary/leavebalance/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    await connectToDB();
    const db = mongoose.connection.db;
    const leaveBalanceCollection = db.collection("leavebalance");

    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");
    const yearStr = searchParams.get("year"); 

    if (!employeeId || employeeId === "undefined") {
      return new Response(
        JSON.stringify({ success: false, error: "Valid employeeId is required" }),
        { status: 400 }
      );
    }

    const currentYear = parseInt(yearStr);
    // Boundaries for the selected year
    const yearStart = new Date(`${currentYear}-01-01T00:00:00.000Z`);
    const yearEnd = new Date(`${currentYear}-12-31T23:59:59.999Z`);

    const history = await leaveBalanceCollection.aggregate([
      {
        $match: { employeeId: employeeId }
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
        // 🔥 FILTER LOGIC:
        // 1. Policy status must be "active"
        // 2. If expirationDate exists: Year must be between effective and expiration
        // 3. If expirationDate is null: Match balance cycle with currentYear
        $match: {
          "policy.status": "active",
          $or: [
            {
              $and: [
                { "policy.expirationDate": { $ne: null } },
                { "policy.effectiveDate": { $lte: yearEnd } },
                { "policy.expirationDate": { $gte: yearStart } }
              ]
            },
            {
              $and: [
                { "policy.expirationDate": { $eq: null } },
                { "cycle": yearStr }
              ]
            }
          ]
        }
      },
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
          used: 1,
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