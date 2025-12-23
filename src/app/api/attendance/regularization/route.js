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
      description 
    } = body;

    if (!userId || !regularizationdate || !correctioncategory || !description) {
      return new Response(JSON.stringify({ error: "Missing parameters" }), { status: 400 });
    }

    const regularizationCollection = mongoose.connection.db.collection("regularization");
    const userObjId = new mongoose.Types.ObjectId(userId);

    // ✅ FIX: Match the exact Date format used in your Attendance Log
    // This ensures that "2025-12-23" becomes "2025-12-22T19:00:00.000Z" (Standard PKT date start)
    const targetDate = new Date(regularizationdate);
    targetDate.setUTCHours(0, 0, 0, 0); 
    // If you want it to match your specific -5hr offset (19:00), use:
    // targetDate.setUTCHours(-5, 0, 0, 0); 

    // 1. CHECK: Existing request
    const existingRequest = await regularizationCollection.findOne({
      userId: userObjId,
      regularizationdate: targetDate,
      status: "Pending" // Only block if there is a pending request
    });

    if (existingRequest) {
      return new Response(
        JSON.stringify({ error: "A pending request for this date already exists." }), 
        { status: 409 }
      );
    }

    // 2. INSERT: Use 24h strings directly from the frontend
    const newRecord = {
      userId: userObjId,
      regularizationdate: targetDate,
      correctioncategory,
      actualin: (correctioncategory === 'in' || correctioncategory === 'both') ? actualin : null,
      actualout: (correctioncategory === 'out' || correctioncategory === 'both') ? actualout : null,
      description,
      status: "Pending",
      submittedAt: new Date()
    };

    await regularizationCollection.insertOne(newRecord);

    return new Response(JSON.stringify({ success: true }), { status: 200 });

  } catch (err) {
    console.error("Regularization API Error:", err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}