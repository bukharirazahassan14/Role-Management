import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    await connectToDB();
    const db = mongoose.connection.db;
    
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");

    if (!employeeId) {
      return new Response(JSON.stringify({ 
        success: false, 
        error: "Employee ID is required" 
      }), { status: 400 });
    }

    const requests = await db.collection("leaverequests")
      .aggregate([
        // 1. Match requests for this specific employee
        { $match: { employeeId: employeeId } },
        
        // 2. Prepare for join: Convert leavePolicyId string to ObjectId
        {
          $addFields: {
            policyObjectId: { 
              $convert: { 
                input: "$leavePolicyId", 
                to: "objectId", 
                onError: null 
              } 
            }
          }
        },
        
        // 3. Join with leavepolicies collection
        {
          $lookup: {
            from: "leavepolicies",
            localField: "policyObjectId",
            foreignField: "_id",
            as: "policyDetails"
          }
        },
        
        // 4. Flatten the policyDetails (from array to object)
        {
          $addFields: {
            policy: { $arrayElemAt: ["$policyDetails", 0] }
          }
        },
        
        // 5. Clean up temporary fields and sort (Most recent first)
        { $sort: { appliedAt: -1 } },
        { $project: { policyDetails: 0, policyObjectId: 0 } }
      ]).toArray();

    return new Response(JSON.stringify({ 
      success: true, 
      data: requests 
    }), { 
      status: 200,
      headers: { "Content-Type": "application/json" }
    });

  } catch (err) {
    console.error("Fetch Requests Error:", err);
    return new Response(JSON.stringify({ 
      success: false, 
      error: err.message 
    }), { status: 500 });
  }
}