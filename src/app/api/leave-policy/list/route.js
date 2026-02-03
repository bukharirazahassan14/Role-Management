//app/api/leave-policy/list/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    // 1️⃣ Connect to Database
    await connectToDB();
    const db = mongoose.connection.db;
    const leavePolicyCollection = db.collection("leavepolicies");

    // 2️⃣ Fetch all policies from the collection
    // We sort by createdAt: -1 to show the most recently created policies first
    const policies = await leavePolicyCollection
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    // 3️⃣ Return the data
    return new Response(
      JSON.stringify({
        success: true,
        data: policies,
      }),
      { 
        status: 200,
        headers: { "Content-Type": "application/json" } 
      }
    );

  } catch (err) {
    console.error("Leave Policy Fetch Error:", err);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: "Failed to fetch leave policies",
        details: err.message 
      }),
      { status: 500 }
    );
  }
}

// Re-exporting your POST method here if they live in the same route file
// export async function POST(req) { ... }