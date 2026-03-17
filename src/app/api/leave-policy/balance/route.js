//api/leave-policy/balance/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    await connectToDB();
    const db = mongoose.connection.db;

    const usersCollection = db.collection("users");
    const leaveBalanceCollection = db.collection("leavebalance");
    const leaveTrailCollection = db.collection("leavetrails");

    const body = await req.json();

    const { leavePolicyId, cycle, openingBalance, targetUsers, applicability } = body;

    if (!leavePolicyId || !cycle || openingBalance === undefined) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400 },
      );
    }

    let usersToInitialize = [];

    // ✅ Logic: If specific selection, use targetUsers IDs. If organization-wide, fetch all active users.
    if (applicability === "specific" && targetUsers && targetUsers.length > 0) {
      usersToInitialize = targetUsers.map(id => ({ _id: new mongoose.Types.ObjectId(id) }));
    } else {
      usersToInitialize = await usersCollection
        .find({ isActive: true })
        .project({ _id: 1 })
        .toArray();
    }

    const leaveBalanceDocs = [];
    const leaveTrailDocs = [];

    for (const user of usersToInitialize) {
      const employeeId = user._id.toString();

      const exists = await leaveBalanceCollection.findOne({
        employeeId,
        leavePolicyId,
        cycle,
      });

      if (exists) continue;

      leaveBalanceDocs.push({
        employeeId,
        leavePolicyId,
        openingBalance: Number(openingBalance),
        accrued: 0,
        used: 0,
        adjusted: 0,
        currentBalance: Number(openingBalance),
        cycle,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      leaveTrailDocs.push({
        employeeId,
        leavePolicyId,
        action: "Initiated",
        value: Number(openingBalance),
        remarks: `Initiated for ${cycle}`,
        performedBy: "SYSTEM",
        createdAt: new Date(),
      });
    }

    if (leaveBalanceDocs.length) {
      await leaveBalanceCollection.insertMany(leaveBalanceDocs);
      await leaveTrailCollection.insertMany(leaveTrailDocs);
    }

    return new Response(
      JSON.stringify({
        success: true,
        inserted: leaveBalanceDocs.length,
      }),
      { status: 201 },
    );
  } catch (err) {
    console.error("Leave Balance Init Error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}