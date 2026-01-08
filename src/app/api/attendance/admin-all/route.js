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

    if (!requestId || !status) {
      return new Response(
        JSON.stringify({ error: "requestId and status are required" }),
        { status: 400 }
      );
    }

    const db = mongoose.connection.db;
    const regularizationCol = db.collection("regularization");
    const attendanceCol = db.collection("attendance");

    // 1️⃣ Fetch the regularization request
    const request = await regularizationCol.findOne({
      _id: new mongoose.Types.ObjectId(requestId),
    });

    if (!request) {
      return new Response(
        JSON.stringify({ error: "Request not found" }),
        { status: 404 }
      );
    }

    const userId = request.userId;

    // 2️⃣ Update the request status first
    await regularizationCol.updateOne(
      { _id: request._id },
      { $set: { status } }
    );

    // 3️⃣ If approved → update attendance
    if (status === "Approved") {
      // 🔹 Convert regularizationdate to PKT YYYY-MM-DD string
      const pktDateStr = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Karachi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(request.regularizationdate);

      // 🔹 PKT midnight → UTC Date
      const attendanceDate = new Date(`${pktDateStr}T00:00:00+05:00`);

      // 🔹 Helper: PKT time string → UTC Date
      const buildDateTime = (timeStr) => {
        if (!timeStr) return null;
        return new Date(`${pktDateStr}T${timeStr}:00+05:00`);
      };

      const requestedCheckIn = buildDateTime(request.actualin);
      const requestedCheckOut = buildDateTime(request.actualout);

      // 🔹 Calculate total minutes
      let totalMinutes = 0;
      if (requestedCheckIn && requestedCheckOut) {
        totalMinutes = Math.round(
          (requestedCheckOut.getTime() - requestedCheckIn.getTime()) / 60000
        );
      }

      // 🔹 Prepare attendance record
      const updateData = {
        userId,
        date: attendanceDate,
        status: "Present",
        created_at: new Date(),
      };

      if (request.correctioncategory === "in") {
        updateData.checkIn = requestedCheckIn;
        updateData.checkOut = null;
        updateData.totalHours = 0;
      } else if (request.correctioncategory === "out") {
        updateData.checkOut = requestedCheckOut;
        const existing = await attendanceCol.findOne({ userId, date: attendanceDate });
        if (existing && existing.checkIn) {
          const diff = requestedCheckOut - new Date(existing.checkIn);
          updateData.totalHours = Math.round(diff / 60000);
        }
      } else if (request.correctioncategory === "both") {
        updateData.checkIn = requestedCheckIn;
        updateData.checkOut = requestedCheckOut;
        updateData.totalHours = totalMinutes;
      }

      // 🔹 Upsert attendance record
      await attendanceCol.updateOne(
        { userId, date: attendanceDate },
        { $set: updateData },
        { upsert: true }
      );
    }

    return new Response(JSON.stringify({ message: `Request ${status}` }), { status: 200 });
  } catch (err) {
    console.error("API Error:", err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}
