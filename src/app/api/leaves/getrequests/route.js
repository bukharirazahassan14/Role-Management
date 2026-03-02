import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    await connectToDB();
    const db = mongoose.connection.db;
    
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");
    const year = searchParams.get("year"); // Get year from params

    if (!employeeId) {
      return new Response(JSON.stringify({ 
        success: false, 
        error: "Employee ID is required" 
      }), { status: 400 });
    }

    // Prepare Date Match for appliedAt
    const matchStage = { employeeId: employeeId };
    
    if (year) {
      const selectedYear = parseInt(year);
      matchStage.appliedAt = {
        $gte: new Date(`${selectedYear}-01-01T00:00:00.000Z`),
        $lt: new Date(`${selectedYear + 1}-01-01T00:00:00.000Z`)
      };
    }

    const requests = await db.collection("leaverequests")
      .aggregate([
        // 1. Match employee AND year based on appliedAt
        { $match: matchStage },
        
        // 2. Prepare for join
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
        
        // 3. Join with leavepolicies
        {
          $lookup: {
            from: "leavepolicies",
            localField: "policyObjectId",
            foreignField: "_id",
            as: "policyDetails"
          }
        },
        
        // 4. Flatten
        {
          $addFields: {
            policy: { $arrayElemAt: ["$policyDetails", 0] }
          }
        },
        
        // 5. Sort and Project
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