//app/api/dashboardAttendance/getNoCheckIn/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST() {
  try {
    await connectToDB();

    // 🇵🇰 Pakistan Standard Time (UTC +5)
    const pktStart = new Date();
    pktStart.setUTCHours(0 - 5, 0, 0, 0); // PKT 00:00

    const pktEnd = new Date();
    pktEnd.setUTCHours(23 - 5, 59, 59, 999); // PKT 23:59:59

    const usersCollection = mongoose.connection.db.collection("users");

    const result = await usersCollection.aggregate([
      {
        $match: {
          isActive: true
        }
      },
      {
        $lookup: {
          from: "attendance",
          let: { userId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$userId", "$$userId"] },
                    { $gte: ["$checkIn", pktStart] },
                    { $lte: ["$checkIn", pktEnd] }
                  ]
                }
              }
            }
          ],
          as: "todayAttendance"
        }
      },
      {
        $match: {
          todayAttendance: { $eq: [] }
        }
      },
      {
        $project: {
          _id: 0,
          name: {
            $concat: ["$firstName", " ", "$lastName"]
          }
        }
      }
    ]).toArray();

    return new Response(JSON.stringify(result), { status: 200 });

  } catch (err) {
    console.error("ABSENT USERS API ERROR:", err);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500 }
    );
  }
}
