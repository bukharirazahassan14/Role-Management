//app/api/leaves/leavebalance/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    await connectToDB();
    const db = mongoose.connection.db;
    
    // Explicitly using the collection name from your requirement
    const leaveBalanceCollection = db.collection("leavebalance");

    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");

    if (!employeeId || employeeId === "undefined") {
      return new Response(
        JSON.stringify({ success: false, error: "Valid employeeId is required" }),
        { status: 400 }
      );
    }

    const data = await leaveBalanceCollection.aggregate([
      {
        $match: { employeeId: employeeId }
      },
      {
        $addFields: {
          // Convert string ID to ObjectId for the lookup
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
          employeeId: 1,
          leavePolicyId: 1,
          name: "$policy.name",
          // Mapping fields directly from your JSON structure
          openingBalance: 1,
          accrued: 1,
          used: 1,
          adjusted: 1,
          currentBalance: 1,
          cycle: 1,
          createdAt: 1,
          // Expiration Logic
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
      { $sort: { name: 1 } }
    ]).toArray();

    return new Response(
      JSON.stringify({ success: true, data }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );

  } catch (err) {
    console.error("Leave Balance API Error:", err);
    return new Response(
      JSON.stringify({ success: false, error: err.message }),
      { status: 500 }
    );
  }
}