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

    // 3️⃣ If approved → update attendance
    if (status === "Approved") {

      // 🔹 PKT calendar date (YYYY-MM-DD)
      const pktDateStr = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Karachi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(regRequest.regularizationdate);

      // 🔹 Attendance date = PKT midnight → UTC
      const attendanceDate = new Date(`${pktDateStr}T00:00:00+05:00`);

      /**
       * ===============================
       * ✅ SAFE CHECK-IN / CHECK-OUT
       * ===============================
       */

      let checkInDate = null;
      let checkOutDate = null;

      // ✅ actualin
      if (regRequest.actualin) {
        if (regRequest.actualin instanceof Date) {
          checkInDate = regRequest.actualin;
        } else {
          checkInDate = new Date(
            `${pktDateStr}T${regRequest.actualin}:00+05:00`
          );
        }
      }

      // ✅ actualout
      if (regRequest.actualout) {
        if (regRequest.actualout instanceof Date) {
          checkOutDate = regRequest.actualout;
        } else {
          checkOutDate = new Date(
            `${pktDateStr}T${regRequest.actualout}:00+05:00`
          );
        }
      }

      // 🔹 Calculate minutes
      let totalHours = 0;
      if (checkInDate && checkOutDate) {
        totalHours = Math.round(
          (checkOutDate.getTime() - checkInDate.getTime()) / 60000
        );
      }

      const attendanceRecord = {
        userId: new mongoose.Types.ObjectId(userId),
        date: attendanceDate,
        checkIn: checkInDate,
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
