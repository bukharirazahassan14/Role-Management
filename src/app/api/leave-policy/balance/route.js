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

    const { leavePolicyId, cycle, openingBalance } = body;

    if (!leavePolicyId || !cycle || openingBalance === undefined) {
      return new Response(
        JSON.stringify({
          error:
            "Missing required fields: leavePolicyId, cycle, openingBalance",
        }),
        { status: 400 },
      );
    }

    // ✅ Fetch all active users
    const users = await usersCollection
      .find({ isActive: true })
      .project({ _id: 1 })
      .toArray();

    const leaveBalanceDocs = [];
    const leaveTrailDocs = [];

    for (const user of users) {
      const employeeId = user._id.toString();

      // ❌ Prevent duplicates
      const exists = await leaveBalanceCollection.findOne({
        employeeId,
        leavePolicyId,
        cycle,
      });

      if (exists) continue;

      // ✅ leavebalance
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

      // ✅ leavetrails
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
