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

    const {
      employeeId,
      leavePolicyId,
      fromDate,
      toDate,
      totalDays,
      teamEmail,
      reason,
      details,
    } = body;

    const startDate = new Date(fromDate);
    const endDate = new Date(toDate);

    // ✅ BASIC VALIDATION
    if (!employeeId || !leavePolicyId || !fromDate || !toDate) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Required fields are missing.",
        }),
        { status: 400 },
      );
    }

    if (endDate < startDate) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "End date cannot be earlier than start date.",
        }),
        { status: 400 },
      );
    }

    // ✅ OVERLAPPING LEAVE VALIDATION
    const existingLeave = await leaveRequestsCollection.findOne({
      employeeId: employeeId,
      status: { $in: ["pending", "approved"] },
      $and: [{ fromDate: { $lte: endDate } }, { toDate: { $gte: startDate } }],
    });

    if (existingLeave) {
      const appliedDate = new Date(existingLeave.fromDate).toLocaleDateString(
        "en-GB",
        { day: "2-digit", month: "short", year: "numeric" },
      );

      return new Response(
        JSON.stringify({
          success: false,
          error: `You've already applied for leave on ${appliedDate}.`,
        }),
        { status: 400 },
      );
    }

    const requestPayload = {
      employeeId,
      leavePolicyId,
      fromDate: startDate,
      toDate: endDate,
      totalDays: Number(totalDays),
      teamEmail: teamEmail?.trim() || null,
      reason: reason?.trim() || "",
      details: details || [],
      status: "pending",
      appliedAt: new Date(),
      updatedAt: new Date(),
    };

    await leaveRequestsCollection.insertOne(requestPayload);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Leave request submitted successfully.",
      }),
      { status: 201 },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        success: false,
        error: "Server error while submitting leave request.",
      }),
      { status: 500 },
    );
  }
}

export async function PUT(req) {
  try {
    await connectToDB();
    const db = mongoose.connection.db;
    const leaveRequestsCollection = db.collection("leaverequests");
    const body = await req.json();

    const {
      requestId,
      fromDate,
      toDate,
      totalDays,
      teamEmail,
      reason,
      details,
      leavePolicyId,
    } = body;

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
        },
      },
    );

    return new Response(
      JSON.stringify({
        success: true,
        message: "Request updated successfully!",
      }),
      { status: 200 },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: err.message }),
      { status: 500 },
    );
  }
}

export async function DELETE(req) {
  try {
    await connectToDB();
    const { searchParams } = new URL(req.url);
    const requestId = searchParams.get("requestId");

    if (!requestId) {
      return new Response(
        JSON.stringify({ success: false, error: "Missing Request ID" }),
        { status: 400 },
      );
    }

    const db = mongoose.connection.db;
    await db
      .collection("leaverequests")
      .deleteOne({ _id: new ObjectId(requestId) });

    return new Response(
      JSON.stringify({
        success: true,
        message: "Request deleted successfully",
      }),
      { status: 200 },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: err.message }),
      { status: 500 },
    );
  }
}
