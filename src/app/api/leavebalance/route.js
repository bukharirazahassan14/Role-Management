import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    // 1️⃣ Connect to Database
    await connectToDB();
    const db = mongoose.connection.db;
    const usersCollection = db.collection("users");

    // 2️⃣ Run aggregation
    const usersWithLeaves = await usersCollection.aggregate([

      // Only active users
      { $match: { isActive: true } },

      // Base user fields
      {
        $project: {
          _id: 1,
          employeeId: { $toString: "$_id" },
          name: { $trim: { input: { $concat: ["$firstName", " ", "$lastName"] } } },
          jd: 1
        }
      },

      // Join leave balances
      {
        $lookup: {
          from: "leavebalance",
          localField: "employeeId",
          foreignField: "employeeId",
          as: "balances"
        }
      },

      // Join leave policies
      {
        $lookup: {
          from: "leavepolicies",
          pipeline: [
            { 
              $project: {
                _id: 0,
                policyId: { $toString: "$_id" },
                name: 1,
                expirationDate: 1
              }
            }
          ],
          as: "policies"
        }
      },

      // Map policies to dynamicLeaves
      {
        $addFields: {
          dynamicLeaves: {
            $map: {
              input: "$policies",
              as: "p",
              in: {
                k: "$$p.name",
                v: {
                  $let: {
                    vars: {
                      balance: {
                        $arrayElemAt: [
                          {
                            $filter: {
                              input: "$balances",
                              as: "b",
                              cond: { $eq: ["$$b.leavePolicyId", "$$p.policyId"] }
                            }
                          },
                          0
                        ]
                      }
                    },
                    in: {
                      $cond: [
                        { $not: ["$$balance"] }, // No policy assigned
                        "-",
                        {
                          $cond: [
                            {
                              $and: [
                                { $ne: ["$$p.expirationDate", null] },
                                { $lt: ["$$p.expirationDate", "$$NOW"] } // expired
                              ]
                            },
                            "Expired",
                            "$$balance.currentBalance" // active
                          ]
                        }
                      ]
                    }
                  }
                }
              }
            }
          }
        }
      },

      // Merge dynamicLeaves into root
      {
        $replaceRoot: {
          newRoot: {
            $mergeObjects: [
              { _id: "$_id", name: "$name", jd: "$jd" },
              { $arrayToObject: "$dynamicLeaves" }
            ]
          }
        }
      }

    ]).toArray();

    // 3️⃣ Return the data
    return new Response(
      JSON.stringify({ success: true, data: usersWithLeaves }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );

  } catch (err) {
    console.error("User Leave Aggregation Error:", err);
    return new Response(
      JSON.stringify({
        success: false,
        error: "Failed to fetch users with leaves",
        details: err.message
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}