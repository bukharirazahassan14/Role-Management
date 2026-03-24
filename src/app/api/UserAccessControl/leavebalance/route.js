//src/app/api/UserAccessControl/leavebalance/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    await connectToDB();
    const db = mongoose.connection.db;

    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");
    const year = searchParams.get("year") || new Date().getFullYear(); // default current year

    if (!employeeId) {
      return new Response(
        JSON.stringify({ success: false, error: "Employee ID is required" }),
        { status: 400 }
      );
    }

    // Aggregation Pipeline
    const leaveBalances = await db
      .collection("leavebalance")
      .aggregate([
        // 1️⃣ Match employee and year/cycle
        {
          $match: {
            employeeId: employeeId,
            cycle: year.toString(),
          },
        },

        // 2️⃣ Convert leavePolicyId to ObjectId if needed
        {
          $addFields: {
            leavePolicyObjId: {
              $cond: {
                if: { $eq: [{ $type: "$leavePolicyId" }, "objectId"] },
                then: "$leavePolicyId",
                else: { $toObjectId: "$leavePolicyId" },
              },
            },
          },
        },

        // 3️⃣ Lookup leavepolicies
        {
          $lookup: {
            from: "leavepolicies",
            localField: "leavePolicyObjId",
            foreignField: "_id",
            as: "policy",
          },
        },

        // 4️⃣ Flatten policy array
        { $unwind: { path: "$policy", preserveNullAndEmptyArrays: true } },

        // 5️⃣ Project final fields with formula
        {
          $project: {
            _id: 0,
            name: "$policy.name",
            value: "$used",
            total: { $subtract: [{ $add: ["$openingBalance", "$accrued"] }, "$adjusted"] },
          },
        },
      ])
      .toArray();

    return new Response(
      JSON.stringify({ success: true, data: leaveBalances }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Fetch LeaveBalance Error:", err);
    return new Response(
      JSON.stringify({ success: false, error: err.message }),
      { status: 500 }
    );
  }
}