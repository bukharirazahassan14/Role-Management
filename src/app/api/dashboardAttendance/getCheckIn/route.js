// app/api/dashboardAttendance/getCheckIn/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST() {
  try {
    await connectToDB();

    /*************************************************
     * 🇵🇰 Pakistan Standard Time (UTC +5)
     *************************************************/

    // PKT start today (00:00)
    const pktStart = new Date();
    pktStart.setUTCHours(0 - 5, 0, 0, 0);

    // PKT end today (23:59:59)
    const pktEnd = new Date();
    pktEnd.setUTCHours(23 - 5, 59, 59, 999);

    /*************************************************
     * Aggregation
     *************************************************/

    const usersCollection = mongoose.connection.db.collection("users");

    const result = await usersCollection
      .aggregate([
        // Only active users
        { $match: { isActive: true } },

        // Lookup today's attendance (PKT)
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

        // Only users who have attendance today
        { $match: { todayAttendance: { $ne: [] } } },

        // Calculate shift + late threshold dynamically
        {
          $addFields: {
            shiftHour: { $toInt: { $arrayElemAt: [{ $split: ["$shiftIn", ":"] }, 0] } },
            shiftMinute: { $toInt: { $arrayElemAt: [{ $split: ["$shiftIn", ":"] }, 1] } },
            lateMinutes: { $toInt: "$lateMark" }
          }
        },
        {
          $addFields: {
            shiftInDatePKT: {
              $dateAdd: {
                startDate: pktStart,
                unit: "minute",
                amount: { $add: [{ $multiply: ["$shiftHour", 60] }, "$shiftMinute"] }
              }
            }
          }
        },
        {
          $addFields: {
            lateThresholdPKT: {
              $dateAdd: {
                startDate: "$shiftInDatePKT",
                unit: "minute",
                amount: "$lateMinutes"
              }
            }
          }
        },

        // Project final fields
        {
          $project: {
            _id: 0,
            name: { $concat: ["$firstName", " ", "$lastName"] },
            role: "$jd",
            status: {
              $cond: [
                { $gt: [{ $arrayElemAt: ["$todayAttendance.checkIn", 0] }, "$lateThresholdPKT"] },
                "Late",
                "Present"
              ]
            },
            time: {
              $let: {
                vars: {
                  hour24: { $hour: { date: { $arrayElemAt: ["$todayAttendance.checkIn", 0] }, timezone: "Asia/Karachi" } },
                  minute: { $minute: { date: { $arrayElemAt: ["$todayAttendance.checkIn", 0] }, timezone: "Asia/Karachi" } }
                },
                in: {
                  $concat: [
                    { 
                      $cond: [
                        { $eq: ["$$hour24", 0] }, "12",
                        { $cond: [
                            { $lte: ["$$hour24", 12] }, { $toString: "$$hour24" },
                            { $toString: { $subtract: ["$$hour24", 12] } }
                        ]}
                      ]
                    },
                    ":",
                    { $cond: [ { $lt: ["$$minute", 10] }, { $concat: ["0", { $toString: "$$minute" }] }, { $toString: "$$minute" } ] },
                    " ",
                    { $cond: [ { $lt: ["$$hour24", 12] }, "AM", "PM" ] }
                  ]
                }
              }
            }
          }
        }
      ])
      .toArray();

    return new Response(JSON.stringify(result || []), { status: 200 });

  } catch (err) {
    console.error("ATTENDANCE TODAY STATUS API ERROR:", err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}
