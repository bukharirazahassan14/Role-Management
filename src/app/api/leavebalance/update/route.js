// /api/leavebalance/update/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    await connectToDB();
    const db = mongoose.connection.db;

    const leaveBalanceCollection = db.collection("leavebalance");
    const leaveTrailCollection = db.collection("leavetrails");

    const body = await req.json();

    const {
      leaveBalanceId,
      employeeId,
      leavePolicyId,
      type,
      value,
      reason,
    } = body;

    if (!leaveBalanceId || !employeeId || !type || !value) {
      return new Response(
        JSON.stringify({ success: false, error: "Missing required fields" }),
        { status: 400 }
      );
    }

    // 1️⃣ Find existing balance
    const balance = await leaveBalanceCollection.findOne({
      _id: new mongoose.Types.ObjectId(leaveBalanceId),
    });

    if (!balance) {
      return new Response(
        JSON.stringify({ success: false, error: "Balance record not found" }),
        { status: 404 }
      );
    }

    // 2️⃣ Calculate updated fields
    let accrued = balance.accrued || 0;
    let used = balance.used || 0;
    let adjusted = balance.adjusted || 0;

    if (type === "Accrued") {
      accrued += Number(value);
    }

    if (type === "Used") {
      used += Number(value);
    }

    if (type === "Adjusted") {
      adjusted += Number(value);
    }

    const newCurrent =
      balance.openingBalance +
      accrued -
      used +
      adjusted;

    // 3️⃣ Update leavebalance
    await leaveBalanceCollection.updateOne(
      { _id: new mongoose.Types.ObjectId(leaveBalanceId) },
      {
        $set: {
          accrued,
          used,
          adjusted,
          currentBalance: newCurrent,
          updatedAt: new Date(),
        },
      }
    );

    // 4️⃣ Insert trail record
    await leaveTrailCollection.insertOne({
      employeeId,
      leavePolicyId,
      action: type,
      value: Number(value),
      remarks: reason || "",
      performedBy: "ADMIN",
      createdAt: new Date(),
    });

    return new Response(
      JSON.stringify({ success: true, message: "Leave updated successfully" }),
      { status: 200 }
    );

  } catch (error) {
    console.error("Leave Update Error:", error);

    return new Response(
      JSON.stringify({
        success: false,
        error: "Failed to update leave balance",
        details: error.message,
      }),
      { status: 500 }
    );
  }
}
