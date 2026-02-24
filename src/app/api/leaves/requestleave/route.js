// app/api/leaves/requestleave/route.js
import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";
import { ObjectId } from "mongodb";

export async function POST(req) {
  try {
    await connectToDB();
    const db = mongoose.connection.db;
    const leaveRequestsCollection = db.collection("leaverequests");
    const body = await req.json();

    const { employeeId, leavePolicyId, fromDate, toDate, totalDays, teamEmail, reason, details } = body;

    const requestPayload = {
      employeeId,
      leavePolicyId,
      fromDate: new Date(fromDate),
      toDate: new Date(toDate),
      totalDays: Number(totalDays),
      teamEmail: teamEmail?.trim() || null,
      reason: reason?.trim() || "",
      details: details || [],
      status: "pending",
      appliedAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await leaveRequestsCollection.insertOne(requestPayload);
    return new Response(JSON.stringify({ success: true, message: "Leave applied successfully!" }), { status: 201 });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: err.message }), { status: 500 });
  }
}

export async function PUT(req) {
  try {
    await connectToDB();
    const db = mongoose.connection.db;
    const leaveRequestsCollection = db.collection("leaverequests");
    const body = await req.json();

    const { requestId, fromDate, toDate, totalDays, teamEmail, reason, details, leavePolicyId } = body;

    const result = await leaveRequestsCollection.updateOne(
      { _id: new ObjectId(requestId) },
      { 
        $set: {
          leavePolicyId,
          fromDate: new Date(fromDate),
          toDate: new Date(toDate),
          totalDays: Number(totalDays),
          teamEmail: teamEmail?.trim() || null,
          reason: reason?.trim() || "",
          details: details || [],
          updatedAt: new Date(),
        } 
      }
    );

    return new Response(JSON.stringify({ success: true, message: "Request updated successfully!" }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: err.message }), { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    await connectToDB();
    const { searchParams } = new URL(req.url);
    const requestId = searchParams.get("requestId");

    if (!requestId) {
      return new Response(JSON.stringify({ success: false, error: "Missing Request ID" }), { status: 400 });
    }

    const db = mongoose.connection.db;
    await db.collection("leaverequests").deleteOne({ _id: new ObjectId(requestId) });

    return new Response(JSON.stringify({ success: true, message: "Request deleted successfully" }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: err.message }), { status: 500 });
  }
}