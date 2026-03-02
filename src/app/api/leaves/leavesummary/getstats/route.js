///api/leaves/leavesummary/getstats/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    await connectToDB();
    const db = mongoose.connection.db;
    
    const leaveRequestsCollection = db.collection("leaverequests");
    const leaveBalanceCollection = db.collection("leavebalance");

    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");
    const selectedYear = searchParams.get("year"); // Keep as string for cycle match

    if (!employeeId || !selectedYear) {
      return new Response(
        JSON.stringify({ success: false, message: "employeeId and year are required" }),
        { status: 400 }
      );
    }

    // 1. Get Approved/Rejected counts from leaverequests
    const startDate = new Date(`${selectedYear}-01-01T00:00:00.000Z`);
    const endDate = new Date(`${parseInt(selectedYear) + 1}-01-01T00:00:00.000Z`);

    const requestStats = await leaveRequestsCollection.aggregate([
      {
        $match: {
          employeeId: employeeId,
          appliedAt: { $gte: startDate, $lt: endDate },
        },
      },
      {
        $group: {
          _id: null,
          rejected: { $sum: { $cond: [{ $eq: ["$status", "rejected"] }, 1, 0] } },
          approved: { $sum: { $cond: [{ $eq: ["$status", "approved"] }, 1, 0] } },
        },
      },
    ]).toArray();

    // 2. Get "booked" (used) from leavebalance
    // Matching employeeId and cycle (year)
    const balanceStats = await leaveBalanceCollection.aggregate([
      {
        $match: {
          employeeId: employeeId,
          cycle: selectedYear.toString()
        },
      },
      {
        $group: {
          _id: null,
          booked: { $sum: "$used" }
        },
      },
    ]).toArray();

    // 3. Merge Results
    const finalStats = {
      approved: requestStats[0]?.approved || 0,
      rejected: requestStats[0]?.rejected || 0,
      booked: balanceStats[0]?.booked || 0
    };

    return new Response(JSON.stringify({ success: true, data: finalStats }), { status: 200 });
  } catch (err) {
    console.error("Leave Summary Error:", err);
    return new Response(JSON.stringify({ success: false, message: "Internal Server Error" }), { status: 500 });
  }
}