import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    await connectToDB();
    const body = await req.json();
    
    const { id, inStr, outStr, status, totalHours } = body;

    if (!id) {
      return new Response(JSON.stringify({ error: "Missing record ID" }), { status: 400 });
    }

    const attendanceCollection = mongoose.connection.db.collection("attendance");
    const recordId = new mongoose.Types.ObjectId(id);

    const existingRecord = await attendanceCollection.findOne({ _id: recordId });
    if (!existingRecord) {
      return new Response(JSON.stringify({ error: "Record not found" }), { status: 404 });
    }

    // Helper to merge the existing record's Date with the new time string
   const parseTimeToDate = (timeStr, baseDate) => {
  if (!timeStr || timeStr === "-" || timeStr === "--:--") return null;

  const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!match) return null;

  let [_, hours, minutes, period] = match;
  let h = parseInt(hours, 10);
  const m = parseInt(minutes, 10);

  if (period.toUpperCase() === "PM" && h !== 12) h += 12;
  if (period.toUpperCase() === "AM" && h === 12) h = 0;

  const d = new Date(baseDate); 
  // matches your check-in file's local time setting
  d.setHours(h, m, 0, 0); 
  return d;
};

    const checkInTime = parseTimeToDate(inStr, existingRecord.date);
    const checkOutTime = parseTimeToDate(outStr, existingRecord.date);

    // Prepare the update object
    const updatePayload = {
      checkIn: checkInTime,
      checkOut: checkOutTime,
      status: status,
      totalHours: parseFloat(totalHours) || 0,
      updated_at: new Date()
    };

    await attendanceCollection.updateOne(
      { _id: recordId },
      { $set: updatePayload }
    );

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err) {
    console.error("Update Error:", err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}