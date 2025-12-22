// app/api/attendance/checkIn/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    await connectToDB();

    const body = await req.json();
    const { userId, checkinDatetime } = body;

    if (!userId || !checkinDatetime) {
      return new Response(JSON.stringify({ error: "Missing parameters" }), { status: 400 });
    }

    const userObjId = new mongoose.Types.ObjectId(userId);
    const passedTime = new Date(checkinDatetime);
    
    // Normalize date to PKT start of day (00:00:00)
    const pktDateStart = new Date(passedTime);
    pktDateStart.setHours(0, 0, 0, 0);

    const attendanceCollection = mongoose.connection.db.collection("attendance");

    // 1️⃣ Perform Upsert: Create collection/record if not available
    // $setOnInsert ensures we don't overwrite an existing check-in
    await attendanceCollection.updateOne(
      { userId: userObjId, date: pktDateStart },
      {
        $setOnInsert: {
          userId: userObjId,
          date: pktDateStart,
          checkIn: passedTime,
          checkOut: null,
          totalHours: null,
          status: "Present",
          created_at: new Date() // Used to determine recordStatus
        }
      },
      { upsert: true }
    );

    // 2️⃣ Aggregate: Confirm status and join User Details
    const results = await attendanceCollection.aggregate([
      {
        $match: {
          userId: userObjId,
          date: pktDateStart
        }
      },
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "u"
        }
      },
      { $unwind: "$u" },
      {
        $project: {
          _id: 0,
          recordStatus: {
            $cond: {
              if: { $gt: [{ $subtract: [new Date(), "$created_at"] }, 3000] },
              then: 1,
              else: 0
            }
          },
          checkIn: 1,
          checkOut: 1,
          totalHours: 1,
          status: 1,
          fullName: { $concat: ["$u.firstName", " ", "$u.lastName"] },
          jd: "$u.jd"
        }
      }
    ]).toArray();

    return new Response(JSON.stringify(results[0]), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });

  } catch (err) {
    console.error("Check-in Error:", err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}