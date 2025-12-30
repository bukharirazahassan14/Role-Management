import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    await connectToDB();
    const body = await req.json();
    const { data } = body;

    if (!Array.isArray(data) || data.length === 0) {
      return new Response(JSON.stringify({ error: "No data provided" }), { status: 400 });
    }

    const attendanceCollection = mongoose.connection.db.collection("attendance");

    const operations = data.map((item) => {
      const checkInDate = item.checkIn ? new Date(item.checkIn) : null;
      const checkOutDate = item.checkOut ? new Date(item.checkOut) : null;

      // Calculate totalHours as total minutes
      let totalMinutes = 0;
      if (checkInDate && checkOutDate) {
        totalMinutes = Math.round((checkOutDate - checkInDate) / 1000 / 60); // total minutes
      } else {
        totalMinutes = Number(item.totalHours) || 0; // fallback
      }

      const status =
        item.status?.charAt(0).toUpperCase() +
        item.status?.slice(1).toLowerCase() || "Present";

      return {
        insertOne: {
          document: {
            userId: new mongoose.Types.ObjectId(item.userId),
            date: new Date(item.date),
            checkIn: checkInDate,
            checkOut: checkOutDate,
            status,
            totalHours: totalMinutes, // store minutes
            created_at: new Date(),
          },
        },
      };
    });

    if (operations.length > 0) {
      await attendanceCollection.bulkWrite(operations);
    }

    return new Response(
      JSON.stringify({ success: true, inserted: operations.length }),
      { status: 200 }
    );
  } catch (err) {
    console.error("Bulk Attendance Save Error:", err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}
