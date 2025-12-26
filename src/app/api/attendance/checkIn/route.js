import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    await connectToDB();
    const body = await req.json();
    
    const { userId, timestamp, action, fetchHistory, fromDate, toDate } = body;

    const attendanceCollection = mongoose.connection.db.collection("attendance");
    const userObjId = new mongoose.Types.ObjectId(userId);

    // ✅ ENHANCED HISTORY FETCH WITH DATE RANGE
    if (fetchHistory) {
      let query = { userId: userObjId };

      // If dates are provided, filter the checkIn field
      if (fromDate && toDate) {
        const start = new Date(fromDate);
        start.setHours(0, 0, 0, 0); // Start of the first day

        const end = new Date(toDate);
        end.setHours(23, 59, 59, 999); // End of the last day

        query.checkIn = {
          $gte: start,
          $lte: end
        };
      }

      const history = await attendanceCollection
        .find(query)
        .sort({ checkIn: -1 }) // Sort by checkIn time descending
        .toArray();
        
      return new Response(JSON.stringify(history), { status: 200 });
    }

    if (!userId || !timestamp || !action) {
      return new Response(JSON.stringify({ error: "Missing parameters" }), { status: 400 });
    }

    const eventTime = new Date(timestamp);
    // Create a date-only object for the 'date' field to group daily records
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
            totalHours: 0,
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
        const totalMinutes = parseFloat((diffMs / 60000).toFixed(2)); 

        await attendanceCollection.updateOne(
          { userId: userObjId, date: pktDateStart },
          {
            $set: {
              checkOut: eventTime,
              totalHours: totalMinutes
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