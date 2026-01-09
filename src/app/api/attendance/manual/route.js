import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    await connectToDB();

    const { date } = await req.json(); // Input: "2026-01-09"

    if (!date) {
      return new Response(
        JSON.stringify({ error: "date is required (YYYY-MM-DD)" }),
        { status: 400 }
      );
    }

    // ✅ Define PKT Start of Day (00:00:00 PKT)
    // This creates the exact date object: 2026-01-08T19:00:00.000Z
    const pktStartOfDay = new Date(`${date}T00:00:00.000+05:00`);

    // Define UTC boundaries for lookup
    const startOfDayUTC = new Date(pktStartOfDay);
    const endOfDayUTC = new Date(startOfDayUTC);
    endOfDayUTC.setDate(endOfDayUTC.getDate() + 1);

    const usersCollection = mongoose.connection.db.collection("users");

    const result = await usersCollection
      .aggregate([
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
                      { $lt: ["$date", endOfDayUTC] },
                    ],
                  },
                },
              },
            ],
            as: "attendanceToday",
          },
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
                      { $lt: ["$regularizationdate", endOfDayUTC] },
                    ],
                  },
                },
              },
            ],
            as: "regularizationToday",
          },
        },

        // Users needing manual entry
        {
          $match: {
            attendanceToday: { $size: 0 },
            regularizationToday: { $size: 0 },
          },
        },

        // Final output
        {
          $project: {
            _id: 1,
            name: {
              $trim: { input: { $concat: ["$firstName", " ", "$lastName"] } },
            },
            jd: { $ifNull: ["$jd", "—"] },
            date: { $literal: pktStartOfDay },
            // ✅ ADD THIS: Returns "2026-01-09" as a simple string
            formattedDate: { $literal: date },
            check_in: { $literal: "" },
            check_out: { $literal: "" },
            total_hours: { $literal: 0 },
            status: { $literal: "MISSEDOUT" },
          },
        },
      ])
      .toArray();

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("MANUAL ENTRY API ERROR:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}
