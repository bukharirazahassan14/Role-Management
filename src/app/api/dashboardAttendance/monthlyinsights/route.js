// app/api/dashboardAttendance/monthlyinsights/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    await connectToDB();

    const { year, month } = await req.json(); // Expect: { year: 2026, month: 1 }

    if (!year || !month) {
      return new Response(
        JSON.stringify({ error: "year and month are required" }),
        { status: 400 }
      );
    }

    const usersCollection = mongoose.connection.db.collection("users");

    const result = await usersCollection.aggregate([
      { $match: { isActive: true } },

      // ===============================
      // Calculate days in month (PKT)
      // ===============================
      {
        $addFields: {
          monthDays: {
            $dayOfMonth: {
              $dateFromParts: {
                year,
                month: month + 1, // get last day of month
                day: 0,
                timezone: "+05:00"
              }
            }
          }
        }
      },

      // ===============================
      // Lookup attendance (PKT)
      // ===============================
      {
        $lookup: {
          from: "attendance",
          let: { userId: "$_id", year: year, month: month },
          pipeline: [
            {
              $addFields: {
                pktDate: { $dateAdd: { startDate: "$date", unit: "hour", amount: 5 } }
              }
            },
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$userId", "$$userId"] },
                    { $eq: [{ $year: "$pktDate" }, "$$year"] },
                    { $eq: [{ $month: "$pktDate" }, "$$month"] }
                  ]
                }
              }
            }
          ],
          as: "attendanceDocs"
        }
      },

      // ===============================
      // Build attendance object
      // ===============================
      {
        $addFields: {
          attendanceArray: {
            $map: {
              input: { $range: [1, { $add: ["$monthDays", 1] }] },
              as: "day",
              in: {
                day: "$$day",
                value: {
                  $let: {
                    vars: {
                      record: {
                        $first: {
                          $filter: {
                            input: "$attendanceDocs",
                            as: "a",
                            cond: { $eq: [{ $dayOfMonth: "$$a.pktDate" }, "$$day"] }
                          }
                        }
                      },
                      weekday: {
                        $dayOfWeek: {
                          $dateAdd: {
                            startDate: {
                              $dateFromParts: { year, month, day: "$$day", hour: 0, minute: 0 }
                            },
                            unit: "hour",
                            amount: 5 // PKT offset
                          }
                        }
                      }
                    },
                    in: {
                      $cond: [
                        { $in: ["$$weekday", [1, 7]] }, // Sunday=1, Saturday=7
                        "H", // Weekends always H
                        {
                          $cond: [
                            { $eq: ["$$record", null] },
                            null, // Drop day if no attendance
                            {
                              $switch: {
                                branches: [
                                  { case: { $eq: ["$$record.status", "Present"] }, then: "P" },
                                  { case: { $eq: ["$$record.status", "Absent"] }, then: "A" },
                                  { case: { $eq: ["$$record.status", "Onleave"] }, then: "L" }
                                ],
                                default: null
                              }
                            }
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

      // ===============================
      // Remove null days & convert to object
      // ===============================
      {
        $addFields: {
          attendance: {
            $arrayToObject: {
              $map: {
                input: {
                  $filter: {
                    input: "$attendanceArray",
                    as: "d",
                    cond: { $ne: ["$$d.value", null] }
                  }
                },
                as: "d",
                in: {
                  k: { $toString: "$$d.day" },
                  v: "$$d.value"
                }
              }
            }
          }
        }
      },

      // ===============================
      // Count total Onleave dynamically
      // ===============================
      {
        $addFields: {
          leaveCount: {
            $size: {
              $filter: {
                input: { $objectToArray: "$attendance" },
                as: "att",
                cond: { $eq: ["$$att.v", "L"] }
              }
            }
          }
        }
      },

      // ===============================
      // Final output
      // ===============================
      {
        $project: {
          _id: 1,
          name: { $concat: ["$firstName", " ", "$lastName"] },
          jd: { $ifNull: ["$jd", "—"] },
          attendance: 1,
          leave: { $literal: 2 },      // Fixed leave field
          leave: "$leaveCount"    // Total Onleave in month
        }
      }
    ]).toArray();

    return new Response(JSON.stringify(result), { status: 200 });
  } catch (err) {
    console.error("MONTHLY ATTENDANCE API ERROR:", err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}
