//src/app/api/leaves/getpast/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    await connectToDB();
    const db = mongoose.connection.db;
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");
    const year = parseInt(searchParams.get("year"));
    const today = new Date();

    if (!employeeId || !year) return new Response(JSON.stringify({ success: false }), { status: 400 });

    const pastLeaves = await db.collection("leaverequests").aggregate([
      {
        $match: {
          employeeId,
          status: "approved",
          appliedAt: {
            $gte: new Date(`${year}-01-01T00:00:00.000Z`),
            $lt: new Date(`${year + 1}-01-01T00:00:00.000Z`)
          },
          // Change: Looking for leaves that finished before today or started before today
          fromDate: { $lt: today } 
        }
      },
      { $addFields: { policyIdObj: { $toObjectId: "$leavePolicyId" } } },
      { $lookup: { from: "leavepolicies", localField: "policyIdObj", foreignField: "_id", as: "p" } },
      { $unwind: "$p" },
      {
        $project: {
          _id: { $toString: "$_id" },
          fromDate: { $dateToString: { format: "%Y-%m-%d", date: "$fromDate" } },
          toDate: { $dateToString: { format: "%Y-%m-%d", date: "$toDate" } },
          name: "$p.name",
          totalDays: 1,
          status: { $literal: "Approved" }
        }
      },
      // Sort by fromDate descending so most recent past leaves are first
      { $sort: { fromDate: -1 } } 
    ]).toArray();

    return new Response(JSON.stringify({ success: true, data: pastLeaves }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ success: false }), { status: 500 });
  }
}