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
      // 4️⃣ Calculate added & used based on action
      {
        $addFields: {
          added: {
            $cond: [
              { $in: ["$action", ["Initiated", "Accrued", "Adjusted", "Allowance Updated"]] },
              "$value",
              0,
            ],
          },
          used: {
            $cond: [
              { $eq: ["$action", "Used"] },
              { $multiply: ["$value", -1] },
              0,
            ],
          },
        },
      },

      // 5️⃣ Sort by createdAt ascending
      { $sort: { createdAt: 1 } },

      // 6️⃣ Running balance
      {
        $setWindowFields: {
          sortBy: { createdAt: 1 },
          output: {
            balance: {
              $sum: { $add: ["$added", "$used"] },
              window: { documents: ["unbounded", "current"] },
            },
          },
        },
      },

      // 7️⃣ Final projection
      {
        $project: {
          _id: 0,
          remarks: 1,
          added: 1,
          used: 1,
          date: {
            $dateToString: {
              format: "%d %b %Y",
              date: "$createdAt",
              timezone: "Asia/Karachi",
            },
          },
          type: "$action", // <-- changed from policy.name to action
          balance: 1,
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
      { status: 500 }
    );
  }
}
