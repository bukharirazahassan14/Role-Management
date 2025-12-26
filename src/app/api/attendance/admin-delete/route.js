import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function DELETE(req) {
  try {
    await connectToDB();
    const body = await req.json();
    const { id } = body;

    if (!id) {
      return new Response(
        JSON.stringify({ error: "Missing record ID" }), 
        { status: 400 }
      );
    }

    const attendanceCollection = mongoose.connection.db.collection("attendance");
    const recordId = new mongoose.Types.ObjectId(id);

    // Perform the deletion
    const result = await attendanceCollection.deleteOne({ _id: recordId });

    if (result.deletedCount === 0) {
      return new Response(
        JSON.stringify({ error: "Record not found" }), 
        { status: 404 }
      );
    }

    return new Response(
      JSON.stringify({ success: true, message: "Record deleted" }), 
      { status: 200 }
    );
  } catch (err) {
    console.error("Delete Error:", err);
    return new Response(
      JSON.stringify({ error: err.message }), 
      { status: 500 }
    );
  }
}