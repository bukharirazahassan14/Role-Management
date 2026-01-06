// app/api/dashboardAttendance/statuscounts/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST() {
  try {
    await connectToDB();

    /*************************************************
     * 🇵🇰 Pakistan Standard Time (UTC +5)
     *************************************************/

    // PKT day start (00:00)
    const pktStart = new Date();
    pktStart.setUTCHours(0 - 5, 0, 0, 0);

    // PKT day end (23:59:59)
    const pktEnd = new Date();
    pktEnd.setUTCHours(23 - 5, 59, 59, 999);

    /*************************************************
     * Aggregation
     *************************************************/

    const usersCollection = mongoose.connection.db.collection("users");

    const result = await usersCollection
      .aggregate([
        {
          $match: { isActive: true }
        },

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

        // Build late threshold dynamically from shiftIn + lateMark
        {
          $addFields: {
            shiftHour: {
              $toInt: { $arrayElemAt: [{ $split: ["$shiftIn", ":"] }, 0] }
            },
            shiftMinute: {
              $toInt: { $arrayElemAt: [{ $split: ["$shiftIn", ":"] }, 1] }
            },
            lateMinutes: { $toInt: "$lateMark" }
          }
        },

        {
          $addFields: {
            shiftInDatePKT: {
              $dateAdd: {
                startDate: pktStart,
                unit: "minute",
                amount: {
                  $add: [
                    { $multiply: ["$shiftHour", 60] },
                    "$shiftMinute"
                  ]
                }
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

        // Flags per user
        {
          $addFields: {
            hasCheckIn: { $gt: [{ $size: "$todayAttendance" }, 0] },

            // Present = Present OR Late
            isPresent: {
              $gt: [
                {
                  $size: {
                    $filter: {
                      input: "$todayAttendance",
                      as: "att",
                      cond: {
                        $in: ["$$att.status", ["Present", "Late"]]
                      }
                    }
                  }
                },
                0
              ]
            },

            // Late = check-in after user's late threshold
            isLate: {
              $gt: [
                {
                  $size: {
                    $filter: {
                      input: "$todayAttendance",
                      as: "att",
                      cond: {
                        $gt: ["$$att.checkIn", "$lateThresholdPKT"]
                      }
                    }
                  }
                },
                0
              ]
            }
          }
        },

        // Final totals
        {
          $group: {
            _id: null,
            Presents: { $sum: { $cond: ["$isPresent", 1, 0] } },
            Late: { $sum: { $cond: ["$isLate", 1, 0] } },
            Absents: { $sum: { $cond: ["$hasCheckIn", 0, 1] } }
          }
        },

        {
          $project: {
            _id: 0,
            Presents: 1,
            Late: 1,
            Absents: 1
          }
        }
      ])
      .toArray();

    return new Response(
      JSON.stringify(
        result[0] || { Presents: 0, Late: 0, Absents: 0 }
      ),
      { status: 200 }
    );

  } catch (err) {
    console.error("ATTENDANCE SUMMARY API ERROR:", err);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500 }
    );
  }
}
