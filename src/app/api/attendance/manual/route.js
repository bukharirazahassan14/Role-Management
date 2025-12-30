import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    await connectToDB();

    const { date } = await req.json();

    if (!date) {
      return new Response(
        JSON.stringify({ error: "date is required (YYYY-MM-DD)" }),
        { status: 400 }
      );
    }

    // 🇵🇰 PKT Date
    const pktDate = new Date(`${date}T00:00:00.000+05:00`);

    const startOfDayUTC = new Date(pktDate);
    startOfDayUTC.setHours(startOfDayUTC.getHours() - 5);

    const endOfDayUTC = new Date(startOfDayUTC);
    endOfDayUTC.setDate(endOfDayUTC.getDate() + 1);

    const usersCollection = mongoose.connection.db.collection("users");

    const result = await usersCollection.aggregate([
      { $match: { isActive: true } },

      // Attendance lookup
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
                    { $gte: ["$date", startOfDayUTC] },
                    { $lt: ["$date", endOfDayUTC] }
                  ]
                }
              }
            }
          ],
          as: "attendanceToday"
        }
      },

      // Regularization lookup
      {
        $lookup: {
          from: "regularization",
          let: { userId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$userId", "$$userId"] },
                    { $eq: ["$status", "Pending"] },
                    { $gte: ["$regularizationdate", startOfDayUTC] },
                    { $lt: ["$regularizationdate", endOfDayUTC] }
                  ]
                }
              }
            }
          ],
          as: "regularizationToday"
        }
      },

      // Users needing manual entry
      {
        $match: {
          attendanceToday: { $size: 0 },
          regularizationToday: { $size: 0 }
        }
      },

      // Final output
      {
        $project: {
          _id: 1,
          name: { $concat: ["$firstName", " ", "$lastName"] },
          jd: { $ifNull: ["$jd", "—"] },
          date: { $literal: date },
          check_in: { $literal: "-" },
          check_out: { $literal: "-" },
          total_hours: { $literal: "0 mins" },
          status: { $literal: "MISSEDOUT" }
        }
      }
    ]).toArray();

    return new Response(JSON.stringify(result), { status: 200 });

  } catch (err) {
    console.error("MANUAL ENTRY API ERROR:", err);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500 }
    );
  }
}
