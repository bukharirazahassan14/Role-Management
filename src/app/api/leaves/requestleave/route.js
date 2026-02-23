//app/api/leaves/requestleave/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    // 1️⃣ Connect DB
    await connectToDB();
    const db = mongoose.connection.db;
    const leaveRequestsCollection = db.collection("leaverequests");

    // 2️⃣ Read body
    const body = await req.json();

    const {
      employeeId,
      leavePolicyId,
      fromDate,
      toDate,
      totalDays,
      teamEmail,
      reason,
      details, // The array of daily breakdown (Full Day/Half Day/Weekend)
    } = body;

    // 3️⃣ Basic validation
    if (!employeeId || !leavePolicyId || !fromDate || !toDate || totalDays === undefined) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Missing required fields: employeeId, leavePolicyId, fromDate, toDate, totalDays",
        }),
        { status: 400 }
      );
    }

    // 4️⃣ Build the Leave Request Document
    const requestPayload = {
      employeeId,
      leavePolicyId,
      fromDate: new Date(fromDate),
      toDate: new Date(toDate),
      totalDays: Number(totalDays),
      teamEmail: teamEmail?.trim() || null,
      reason: reason?.trim() || "",
      details: details || [], // Breakdown of days
      status: "pending",      // Initial status is always pending
      appliedAt: new Date(),
      updatedAt: new Date(),
    };

    // 5️⃣ Insert Leave Request only
    // (Balance update logic will move to the Admin Approval API later)
    const result = await leaveRequestsCollection.insertOne(requestPayload);

    return new Response(
      JSON.stringify({
        success: true,
        requestId: result.insertedId,
        message: "Leave request submitted successfully and is pending approval",
      }),
      { status: 201 }
    );

  } catch (err) {
    console.error("Leave Request Submission Error:", err);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: "Failed to submit leave request", 
        details: err.message 
      }),
      { status: 500 }
    );
  }
}