// app/api/attendance/regularization/route.js
import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    await connectToDB();
    const body = await req.json();

    const {
      userId,
      regularizationdate,
      correctioncategory,
      actualin,
      actualout,
      description,
    } = body;

    if (!userId || !regularizationdate || !correctioncategory || !description) {
      return new Response(
        JSON.stringify({ error: "Missing parameters" }),
        { status: 400 }
      );
    }

    const db = mongoose.connection.db;
    const regularizationCollection = db.collection("regularization");
    const attendanceCollection = db.collection("attendance");

    const userObjId = new mongoose.Types.ObjectId(userId);

    /**
     * ✅ PKT → UTC conversion
     * Treat incoming date as PKT 00:00, convert to UTC for storage
     */
    const [year, month, day] = regularizationdate.split("-").map(Number);
    const targetDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0)); // 00:00 PKT
    targetDate.setUTCHours(targetDate.getUTCHours() - 5); // UTC storage

    // 1️⃣ Block duplicate pending requests
    const existingRequest = await regularizationCollection.findOne({
      userId: userObjId,
      regularizationdate: targetDate,
      status: "Pending",
    });

    if (existingRequest) {
      return new Response(
        JSON.stringify({
          error: "A pending request for this date already exists.",
        }),
        { status: 409 }
      );
    }

    /**
     * 2️⃣ If correction is OUT → fetch checkIn from attendance
     */
    let resolvedCheckIn = actualin || null;

    if (correctioncategory === "out") {
      const attendance = await attendanceCollection.findOne({
        userId: userObjId,
        date: targetDate,
      });

      if (!attendance || !attendance.checkIn) {
        return new Response(
          JSON.stringify({
            error: "No attendance check-in found for this date",
          }),
          { status: 404 }
        );
      }

      // ✅ Use stored value AS-IS
      resolvedCheckIn = attendance.checkIn;
    }

    // 3️⃣ Insert regularization
    const newRecord = {
      userId: userObjId,
      regularizationdate: targetDate,
      correctioncategory,
      actualin:
        correctioncategory === "in" || correctioncategory === "both"
          ? actualin
          : resolvedCheckIn,
      actualout:
        correctioncategory === "out" || correctioncategory === "both"
          ? actualout
          : null,
      description,
      status: "Pending",
      submittedAt: new Date(),
    };

    await regularizationCollection.insertOne(newRecord);

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err) {
    console.error("Regularization API Error:", err);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500 }
    );
  }
}
