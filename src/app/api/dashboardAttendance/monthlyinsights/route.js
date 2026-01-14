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

      // ========================================================
      // 1. Prepare User Rules (Shift In/Out & Thresholds)
      // ========================================================
      {
        $addFields: {
          shiftInMins: {
            $let: {
              vars: { parts: { $split: [{ $ifNull: ["$shiftIn", "10:00"] }, ":"] } },
              in: { $add: [{ $multiply: [{ $toInt: { $arrayElemAt: ["$$parts", 0] } }, 60] }, { $toInt: { $arrayElemAt: ["$$parts", 1] } }] }
            }
          },
          shiftOutMins: {
            $let: {
              vars: { parts: { $split: [{ $ifNull: ["$shiftOut", "19:00"] }, ":"] } },
              in: { $add: [{ $multiply: [{ $toInt: { $arrayElemAt: ["$$parts", 0] } }, 60] }, { $toInt: { $arrayElemAt: ["$$parts", 1] } }] }
            }
          }
        }
      },
      {
        $addFields: {
          lateLimitMins: { $add: ["$shiftInMins", { $toInt: { $ifNull: ["$lateMark", "30"] } }] },
          // Formula: ((shiftOut - shiftIn) / 2) + 90 mins
          considerHalfTimeMins: { 
            $add: [{ $divide: [{ $subtract: ["$shiftOutMins", "$shiftInMins"] }, 2] }, 90] 
          }
        }
      },

      // ===============================
      // Calculate days in month (PKT)
      // ===============================
      {
        $addFields: {
          monthDays: {
            $dayOfMonth: {
              $dateFromParts: {
                year,
                month: month + 1,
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
                            startDate: { $dateFromParts: { year, month, day: "$$day", hour: 0, minute: 0 } },
                            unit: "hour",
                            amount: 5
                          }
                        }
                      }
                    },
                    in: {
                      $cond: [
                        { $in: ["$$weekday", [1, 7]] }, "H", // Weekends
                        {
                          $cond: [
                            { $eq: ["$$record", null] }, null, // DROP day if NO RECORD in DB
                            {
                              $switch: {
                                branches: [
                                  { case: { $eq: ["$$record.status", "Absent"] }, then: "A" },
                                  { case: { $eq: ["$$record.status", "Onleave"] }, then: "L" },
                                  { 
                                    case: { $eq: ["$$record.status", "Present"] }, 
                                    then: {
                                      $let: {
                                        vars: {
                                          checkInTime: {
                                            $let: {
                                              vars: { pktIn: { $dateAdd: { startDate: "$$record.checkIn", unit: "hour", amount: 5 } } },
                                              in: { $add: [{ $multiply: [{ $hour: "$$pktIn" }, 60] }, { $minute: "$$pktIn" }] }
                                            }
                                          },
                                          actualTotalHours: { $ifNull: ["$$record.totalHours", 0] }
                                        },
                                        in: {
                                          $switch: {
                                            branches: [
                                              // 1. Check Half Day Rule
                                              { case: { $lt: ["$$actualTotalHours", "$considerHalfTimeMins"] }, then: "HD" },
                                              // 2. Check Late Rule
                                              { case: { $gt: ["$$checkInTime", "$lateLimitMins"] }, then: "Late" }
                                            ],
                                            default: "P"
                                          }
                                        }
                                      }
                                    }
                                  }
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
      // Remove null days & Final Project
      // ===============================
      {
        $addFields: {
          attendance: {
            $arrayToObject: {
              $map: {
                input: { $filter: { input: "$attendanceArray", as: "d", cond: { $ne: ["$$d.value", null] } } },
                as: "d",
                in: { k: { $toString: "$$d.day" }, v: "$$d.value" }
              }
            }
          }
        }
      },
      {
        $project: {
          _id: 1,
          name: { $concat: ["$firstName", " ", "$lastName"] },
          jd: { $ifNull: ["$jd", "—"] },
          attendance: 1,
          leave: {
            $size: {
              $filter: {
                input: { $objectToArray: "$attendance" },
                as: "att",
                cond: { $eq: ["$$att.v", "L"] }
              }
            }
          }
        }
      }
    ]).toArray();

    return new Response(JSON.stringify(result), { status: 200 });
  } catch (err) {
    console.error("MONTHLY ATTENDANCE API ERROR:", err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}