import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    await connectToDB();

    const { requestId, status, userId } = await req.json();

    if (!requestId || !status || !userId) {
      return new Response(
        JSON.stringify({ error: "requestId, status, and userId are required" }),
        { status: 400 }
      );
    }

    const db = mongoose.connection.db;

    // 1️⃣ Fetch regularization request
    const regRequest = await db.collection("regularization").findOne({
      _id: new mongoose.Types.ObjectId(requestId),
    });

    if (!regRequest) {
      return new Response(
        JSON.stringify({ error: "Record not found" }),
        { status: 404 }
      );
    }

    // 2️⃣ Update regularization status
    await db.collection("regularization").updateOne(
      { _id: regRequest._id },
      { $set: { status } }
    );

    // 3️⃣ If approved → insert/update attendance
    if (status === "Approved") {

      /**
       * ===============================
       * ✅ FIXED DATE LOGIC (PKT SAFE)
       * ===============================
       */

      // Extract PKT calendar date (YYYY-MM-DD)
      const pktDateStr = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Karachi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(regRequest.regularizationdate);

      // ✅ Attendance date = PKT midnight → UTC
      const attendanceDate = new Date(`${pktDateStr}T00:00:00+05:00`);

      // ✅ Build check-in / check-out from PKT date
      const checkInDate = regRequest.actualin
        ? new Date(`${pktDateStr}T${regRequest.actualin}:00+05:00`)
        : null;

      const checkOutDate = regRequest.actualout
        ? new Date(`${pktDateStr}T${regRequest.actualout}:00+05:00`)
        : null;

      let totalHours = 0;
      if (checkInDate && checkOutDate) {
        totalHours = Math.round((checkOutDate - checkInDate) / 60000);
      }

      const attendanceRecord = {
        userId: new mongoose.Types.ObjectId(userId),
        date: attendanceDate,        // ✅ 2026-01-05T19:00:00.000Z
        checkIn: checkInDate,        // ✅ 2026-01-06T08:00:00.000Z
        checkOut: checkOutDate,
        created_at: new Date(),
        status: "Present",
        totalHours,
      };

      const existing = await db.collection("attendance").findOne({
        userId: attendanceRecord.userId,
        date: attendanceDate,
      });

      if (existing) {
        await db.collection("attendance").updateOne(
          { _id: existing._id },
          { $set: attendanceRecord }
        );
      } else {
        await db.collection("attendance").insertOne(attendanceRecord);
      }
    }

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (error) {
    console.error("Approved/Decline API Error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500 }
    );
  }
}
