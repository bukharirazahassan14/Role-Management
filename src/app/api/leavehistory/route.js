import { NextResponse } from "next/server";
import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    await connectToDB();

    const { employeeId, from, to, leaveType } = await req.json();

    const matchStage = {
      employeeId: employeeId,
      createdAt: {
        $gte: new Date(from),
        $lte: new Date(to),
      },
    };

    const pipeline = [
      // 1️⃣ Match employee + date
      { $match: matchStage },

      // 2️⃣ Convert leavePolicyId to ObjectId
      {
        $addFields: {
          leavePolicyObjectId: { $toObjectId: "$leavePolicyId" },
        },
      },

      // 3️⃣ Lookup policy details
      {
        $lookup: {
          from: "leavepolicies",
          localField: "leavePolicyObjectId",
          foreignField: "_id",
          as: "policy",
        },
      },
      { $unwind: "$policy" },

      // 4️⃣ Lookup leavebalance
      {
        $lookup: {
          from: "leavebalance",
          let: {
            empId: "$employeeId",
            policyId: "$leavePolicyId",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$employeeId", "$$empId"] },
                    { $eq: ["$leavePolicyId", "$$policyId"] },
                  ],
                },
              },
            },
          ],
          as: "balanceDoc",
        },
      },
      {
        $addFields: {
          balanceDoc: { $arrayElemAt: ["$balanceDoc", 0] },
        },
      },
    ];

    // ✅ Apply leaveType filter ONLY if provided
    if (leaveType && leaveType !== "") {
      pipeline.push({
        $match: {
          "policy.name": leaveType,
        },
      });
    }

    pipeline.push(
      // 5️⃣ Calculate added & used per row
      {
        $addFields: {
          added: {
            $cond: [
              {
                $in: [
                  "$action",
                  ["Initiated", "Accrued", "Adjusted", "Allowance Updated", "Reset Policy"],
                ],
              },
              "$value",
              0,
            ],
          },
          used: {
            $cond: [
              { $eq: ["$action", "Used"] },
              { $abs: "$value" },
              0,
            ],
          },
        },
      },

      // 6️⃣ Sort by date to ensure sequence is correct
      { $sort: { createdAt: 1 } },

      // 7️⃣ Group everything to calculate the complex running balance
      // We use $group + $reduce to handle the "Reset" overwrite logic
      {
        $group: {
          _id: "$employeeId",
          items: { $push: "$$ROOT" },
        },
      },
      {
        $addFields: {
          items: {
            $reduce: {
              input: "$items",
              initialValue: { currentBal: 0, results: [] },
              in: {
                currentBal: {
                  $cond: [
                    { $eq: ["$$this.action", "Reset Policy"] },
                    "$$this.value", // Overwrite balance on Reset
                    { $subtract: [{ $add: ["$$value.currentBal", "$$this.added"] }, "$$this.used"] }
                  ]
                },
                results: {
                  $concatArrays: [
                    "$$value.results",
                    [
                      {
                        $mergeObjects: [
                          "$$this",
                          {
                            calculatedBalance: {
                              $cond: [
                                { $eq: ["$$this.action", "Reset Policy"] },
                                "$$this.value",
                                { $subtract: [{ $add: ["$$value.currentBal", "$$this.added"] }, "$$this.used"] }
                              ]
                            }
                          }
                        ]
                      }
                    ]
                  ]
                }
              }
            }
          }
        }
      },
      { $unwind: "$items.results" },
      { $replaceRoot: { newRoot: "$items.results" } },

      // 8️⃣ Final projection
      {
        $project: {
          _id: 0,
          remarks: 1,
          added: { $cond: [{ $eq: ["$action", "Reset Policy"] }, 0, "$added"] }, // UI fix: don't show reset as "added"
          used: 1,
          date: {
            $dateToString: {
              format: "%d %b %Y",
              date: "$createdAt",
              timezone: "Asia/Karachi",
            },
          },
          type: "$action",
          balance: "$calculatedBalance",
        },
      }
    );

    const data = await mongoose.connection.db
      .collection("leavetrails")
      .aggregate(pipeline)
      .toArray();

    return NextResponse.json({ success: true, data });

  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, message: "Something went wrong" },
      { status: 500 },
    );
  }
}