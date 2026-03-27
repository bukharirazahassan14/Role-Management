import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    // 1️⃣ Connect to DB
    await connectToDB();
    const db = mongoose.connection.db;
    const usersCollection = db.collection("users");

    // 2️⃣ Run your aggregation exactly as provided
    const usersWithLeaves = await usersCollection.aggregate([

      { $match: { isActive: true } },

      {
        $project: {
          _id: 1,
          employeeId: { $toString: "$_id" },
          name: { $trim: { input: { $concat: ["$firstName", " ", "$lastName"] } } },
          jd: 1
        }
      },

      {
        $lookup: {
          from: "leavebalance",
          localField: "employeeId",
          foreignField: "employeeId",
          as: "balances"
        }
      },

      {
        $lookup: {
          from: "leavepolicies",
          pipeline: [
            { $match: { status: "active" } },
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
                        { $not: ["$$balance"] },
                        "-",
                        {
                          $cond: [
                            {
                              $and: [
                                { $ne: ["$$p.expirationDate", null] },
                                { $lt: ["$$p.expirationDate", "$$NOW"] }
                              ]
                            },
                            "Expired",
                            "$$balance.currentBalance"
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

    // 3️⃣ Return results
    return new Response(
      JSON.stringify({ success: true, data: usersWithLeaves }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );

  } catch (err) {
    console.error("Aggregation Error:", err);
    return new Response(
      JSON.stringify({ success: false, error: err.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}