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

      // Base user fields (include _id)
      {
        $project: {
          _id: 1, // ✅ keep original ObjectId
          employeeId: { $toString: "$_id" },
          name: {
            $trim: {
              input: { $concat: ["$firstName", " ", "$lastName"] }
            }
          },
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

      // Join leave policies to get names
      {
        $lookup: {
          from: "leavepolicies",
          let: { policyIds: "$balances.leavePolicyId" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $in: [{ $toString: "$_id" }, "$$policyIds"]
                }
              }
            },
            {
              $project: {
                _id: 0,
                policyId: { $toString: "$_id" },
                name: 1
              }
            }
          ],
          as: "policies"
        }
      },

      // Convert leave balances → flat key-value pairs
      {
        $addFields: {
          dynamicLeaves: {
            $map: {
              input: "$balances",
              as: "b",
              in: {
                k: {
                  $let: {
                    vars: {
                      policy: {
                        $arrayElemAt: [
                          {
                            $filter: {
                              input: "$policies",
                              as: "p",
                              cond: {
                                $eq: ["$$p.policyId", "$$b.leavePolicyId"]
                              }
                            }
                          },
                          0
                        ]
                      }
                    },
                    in: "$$policy.name"
                  }
                },
                v: "$$b.currentBalance"
              }
            }
          }
        }
      },

      // Merge dynamic leave fields into root document (include _id)
      {
        $replaceRoot: {
          newRoot: {
            $mergeObjects: [
              {
                _id: "$_id",   // ✅ now included
                name: "$name",
                jd: "$jd"
              },
              {
                $arrayToObject: "$dynamicLeaves"
              }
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
