//app/api/attendance/checkIn/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    await connectToDB();
    const body = await req.json();
    
    const { userId, timestamp, action, fetchHistory } = body;

    const attendanceCollection = mongoose.connection.db.collection("attendance");
    const userObjId = new mongoose.Types.ObjectId(userId);

    if (fetchHistory) {
      const history = await attendanceCollection
        .find({ userId: userObjId })
        .sort({ date: -1 })
        .limit(10)
        .toArray();
      return new Response(JSON.stringify(history), { status: 200 });
    }

    if (!userId || !timestamp || !action) {
      return new Response(JSON.stringify({ error: "Missing parameters" }), { status: 400 });
    }

    const eventTime = new Date(timestamp);
    const pktDateStart = new Date(eventTime);
    pktDateStart.setHours(0, 0, 0, 0);

    if (action === "checkin") {
      await attendanceCollection.updateOne(
        { userId: userObjId, date: pktDateStart },
        {
          $setOnInsert: {
            userId: userObjId,
            date: pktDateStart,
            checkIn: eventTime,
            checkOut: null,
            totalHours: 0, // Initialize with 0 minutes
            status: "Present",
            created_at: new Date()
          }
        },
        { upsert: true }
      );
} else if (action === "checkout") {
      const record = await attendanceCollection.findOne({ userId: userObjId, date: pktDateStart });
      
      if (record && record.checkIn) {
        const diffMs = eventTime - new Date(record.checkIn);
        
        // FIX: Use parseFloat and toFixed(2) to save accurate minutes
        // This turns 61 seconds into 1.02 instead of just 1
        const totalMinutes = parseFloat((diffMs / 60000).toFixed(2)); 

        await attendanceCollection.updateOne(
          { userId: userObjId, date: pktDateStart },
          {
            $set: {
              checkOut: eventTime,
              totalHours: totalMinutes // Now saves 1.02, 22.5, etc.
            }
          }
        );
      }
    }

    return new Response(JSON.stringify({ success: true, action }), { status: 200 });
  } catch (err) {
    console.error("API Error:", err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}