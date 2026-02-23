//app/api/leaves/getrequests/route.js
import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    await connectToDB();
    const db = mongoose.connection.db;
    
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");

    if (!employeeId) {
      return new Response(JSON.stringify({ error: "Employee ID is required" }), { status: 400 });
    }

    const requests = await db.collection("leaverequests")
      .aggregate([
        { $match: { employeeId: employeeId } },
        {
          // Convert string leavePolicyId to ObjectId for the join
          $addFields: {
            policyObjectId: { $toObjectId: "$leavePolicyId" }
          }
        },
        {
          $lookup: {
            from: "leavepolicies",
            localField: "policyObjectId",
            foreignField: "_id",
            as: "policyDetails"
          }
        },
        { $sort: { appliedAt: -1 } }
      ]).toArray();

    return new Response(JSON.stringify({ success: true, data: requests }), { status: 200 });
  } catch (err) {
    console.error("Fetch Requests Error:", err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}