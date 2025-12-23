import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET() {
  try {
    await connectToDB();
    const attendanceCol = mongoose.connection.db.collection("attendance");
    const regularizationCol = mongoose.connection.db.collection("regularization");

    const history = await attendanceCol.aggregate([
      { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "user" } },
      { $unwind: "$user" },
      { $sort: { date: -1 } }
    ]).toArray();

    const regularization = await regularizationCol.aggregate([
      { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "user" } },
      { $unwind: "$user" },
      { $sort: { submittedAt: -1 } }
    ]).toArray();

    return new Response(JSON.stringify({ history, regularization }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}

export async function POST(req) {
  try {
    await connectToDB();
    const { requestId, status } = await req.json();

    const regularizationCol = mongoose.connection.db.collection("regularization");
    const attendanceCol = mongoose.connection.db.collection("attendance");

    const request = await regularizationCol.findOne({ _id: new mongoose.Types.ObjectId(requestId) });
    if (!request) return new Response(JSON.stringify({ error: "Request not found" }), { status: 404 });

    if (status === "Approved") {
      const userId = request.userId;
      
      // ✅ STEP 1: Normalize Date to match Employee Process (19:00:00.000Z)
      // We take the requested date and force it to the PKT start-of-day equivalent
      const attendanceDate = new Date(request.regularizationdate);
      attendanceDate.setUTCHours(-5, 0, 0, 0); 

      // ✅ STEP 2: Helper to combine Date + 24h string into a UTC Date Object
      const buildDateTime = (timeStr) => {
        if (!timeStr) return null;
        const [hrs, mins] = timeStr.split(":").map(Number);
        const dt = new Date(request.regularizationdate);
        // Subtract 5 to convert PKT input to UTC
        dt.setUTCHours(hrs - 5, mins, 0, 0);
        return dt;
      };

      const requestedCheckIn = buildDateTime(request.actualin);
      const requestedCheckOut = buildDateTime(request.actualout);

      // ✅ STEP 3: Calculate totalHours if both times exist
      let totalMinutes = 0;
      if (requestedCheckIn && requestedCheckOut) {
        const diffMs = requestedCheckOut - requestedCheckIn;
        totalMinutes = parseFloat((diffMs / 60000).toFixed(2));
      }

      // ✅ STEP 4: UPSERT (Update existing employee record or create new)
      const updateData = {
        userId: userId,
        date: attendanceDate,
        status: "Present",
        created_at: new Date()
      };

      if (request.correctioncategory === "in") {
        updateData.checkIn = requestedCheckIn;
        updateData.checkOut = null;
        updateData.totalHours = 0;
      } else if (request.correctioncategory === "out") {
        updateData.checkOut = requestedCheckOut;
        // If updating "out", we try to calculate hours based on existing checkIn
        const existing = await attendanceCol.findOne({ userId, date: attendanceDate });
        if (existing && existing.checkIn) {
            const diff = requestedCheckOut - new Date(existing.checkIn);
            updateData.totalHours = parseFloat((diff / 60000).toFixed(2));
        }
      } else if (request.correctioncategory === "both") {
        updateData.checkIn = requestedCheckIn;
        updateData.checkOut = requestedCheckOut;
        updateData.totalHours = totalMinutes;
      }

      await attendanceCol.updateOne(
        { userId: userId, date: attendanceDate },
        { $set: updateData },
        { upsert: true }
      );
    }

    // Finally update regularization request status
    await regularizationCol.updateOne(
      { _id: new mongoose.Types.ObjectId(requestId) },
      { $set: { status: status } }
    );

    return new Response(JSON.stringify({ message: `Request ${status}` }), { status: 200 });

  } catch (err) {
    console.error("API Error:", err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}