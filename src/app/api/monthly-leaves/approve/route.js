// src/app/api/monthly-leaves/approve/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    await connectToDB();
    const db = mongoose.connection.db;

    const leaveRequests = db.collection("leaverequests");
    const leaveBalance = db.collection("leavebalance");
    const leaveTrails = db.collection("leavetrails");

    const body = await req.json();
    const { requestId, employeeId, leavePolicyId, duration, remarks, action } = body;

    if (!requestId || !employeeId || !leavePolicyId || !action) {
      return new Response(
        JSON.stringify({ success: false, error: "Missing required fields" }),
        { status: 400 }
      );
    }

    const requestObjectId = new mongoose.Types.ObjectId(requestId);

    // 1️⃣ Find leave request
    const request = await leaveRequests.findOne({ _id: requestObjectId });

    if (!request) {
      return new Response(
        JSON.stringify({ success: false, error: "Leave request not found" }),
        { status: 404 }
      );
    }

    // If already approved or rejected, block further action
    if (request.status === "approved" || request.status === "rejected") {
      return new Response(
        JSON.stringify({ success: false, error: `Request already ${request.status}` }),
        { status: 400 }
      );
    }

    // 2️⃣ Update leave request status
    const newStatus = action === "approve" ? "approved" : "rejected";

    await leaveRequests.updateOne(
      { _id: requestObjectId },
      { $set: { status: newStatus, updatedAt: new Date() } }
    );

    // 3️⃣ Only update balance & trail if action is approve
    if (action === "approve") {
      const year = new Date().getFullYear().toString();

      const balance = await leaveBalance.findOne({
        employeeId: employeeId,
        leavePolicyId: leavePolicyId,
        cycle: year,
      });

      if (!balance) {
        return new Response(
          JSON.stringify({ success: false, error: "Leave balance record not found" }),
          { status: 404 }
        );
      }

      const newUsed = (balance.used || 0) + Number(duration || request.totalDays);

      const newCurrentBalance =
        (balance.openingBalance || 0) +
        (balance.accrued || 0) -
        newUsed +
        (balance.adjusted || 0);

      // Update leave balance
      await leaveBalance.updateOne(
        { _id: balance._id },
        { $set: { used: newUsed, currentBalance: newCurrentBalance, updatedAt: new Date() } }
      );

      // Create leave trail
      await leaveTrails.insertOne({
        employeeId: employeeId,
        leavePolicyId: leavePolicyId,
        action: "Used",
        value: Number(duration || request.totalDays),
        remarks: remarks || "Leave Approved",
        performedBy: "ADMIN",
        createdAt: new Date(),
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Leave ${newStatus} successfully`,
      }),
      { status: 200 }
    );
  } catch (error) {
    console.error("Leave Approval/Rejection Error:", error);

    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500 }
    );
  }
}