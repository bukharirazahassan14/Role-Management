//app/api/attendance/status/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    await connectToDB();
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId || userId === "null" || userId === "undefined") {
      return new Response(JSON.stringify({ error: "Invalid User ID" }), { 
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const userObjId = new mongoose.Types.ObjectId(userId);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const users = mongoose.connection.db.collection("users");
    const attendance = mongoose.connection.db.collection("attendance");
    const regularization = mongoose.connection.db.collection("regularization");

    // 1. Get User Profile
    const user = await users.findOne({ _id: userObjId });
    if (!user) {
      return new Response(JSON.stringify({ error: "User not found" }), { 
        status: 404,
        headers: { 'Content-Type': 'application/json' } 
      });
    }

    // 2. Get Today's specific record
    const todayRecord = await attendance.findOne({ userId: userObjId, date: today });

    // 3. Get Last 30 Days History
    const history = await attendance.find({ userId: userObjId })
      .sort({ date: -1 })
      .limit(30)
      .toArray();

    // 4. Get Regularization History - Wrap in try/catch or check if collection exists
    let regularizationHistory = [];
    try {
        regularizationHistory = await regularization.find({ userId: userObjId })
          .sort({ submittedAt: -1 })
          .toArray();
    } catch (regErr) {
        console.log("Regularization collection might not exist yet:", regErr.message);
    }

    const responseData = {
      profile: {
        fullName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || "Employee",
        jd: user.jd || "Staff"
      },
      today: todayRecord ? {
        ...todayRecord,
        recordStatus: todayRecord.checkOut ? 2 : 1 
      } : { recordStatus: 0 },
      history: history || [],
      regularization: regularizationHistory || []
    };

    return new Response(JSON.stringify(responseData), { 
      status: 200,
      headers: { 'Content-Type': 'application/json' } 
    });

  } catch (err) {
    console.error("API Status Error:", err);
    return new Response(JSON.stringify({ error: err.message }), { 
      status: 500,
      headers: { 'Content-Type': 'application/json' } 
    });
  }
}