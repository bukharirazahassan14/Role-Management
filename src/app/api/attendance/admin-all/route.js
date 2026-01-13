//app/api/attendance/admin-all/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    await connectToDB();
    
    // ✅ Extract search parameters from URL
    const { searchParams } = new URL(req.url);
    const fromDate = searchParams.get("fromDate");
    const toDate = searchParams.get("toDate");
    const search = searchParams.get("search");
    const status = searchParams.get("status");

    const attendanceCol = mongoose.connection.db.collection("attendance");
    const regularizationCol = mongoose.connection.db.collection("regularization");

    // ✅ Build the Match object for Attendance
    let dateFilter = {};
    if (fromDate && toDate) {
      dateFilter.date = {
        $gte: new Date(new Date(fromDate).setHours(0, 0, 0, 0)),
        $lte: new Date(new Date(toDate).setHours(23, 59, 59, 999)),
      };
    }

    // Add status filter if not "all"
    if (status && status !== "all") {
      dateFilter.status = { $regex: new RegExp(`^${status}$`, "i") };
    }

    const history = await attendanceCol.aggregate([
      { $match: dateFilter }, 

      { 
        $lookup: { 
          from: "users", 
          localField: "userId", 
          foreignField: "_id", 
          as: "user" 
        } 
      },
      { $unwind: "$user" },

      // ✅ Filter by name if search exists
      ...(search ? [{
        $match: {
          $or: [
            { "user.firstName": { $regex: search, $options: "i" } },
            { "user.lastName": { $regex: search, $options: "i" } }
          ]
        }
      }] : []),

      /* ===============================
         PKT Conversion (for time logic)
      =============================== */
      {
        $addFields: {
          pktCheckIn: {
            $cond: [
              { $ne: ["$checkIn", null] },
              { $dateAdd: { startDate: "$checkIn", unit: "hour", amount: 5 } },
              null
            ]
          },
          pktCheckOut: {
            $cond: [
              { $ne: ["$checkOut", null] },
              { $dateAdd: { startDate: "$checkOut", unit: "hour", amount: 5 } },
              null
            ]
          }
        }
      },

      /* ===============================
         Minutes calculation
      =============================== */
      {
        $addFields: {
          checkInMinutes: {
            $cond: [
              { $ne: ["$pktCheckIn", null] },
              {
                $add: [
                  { $multiply: [{ $hour: "$pktCheckIn" }, 60] },
                  { $minute: "$pktCheckIn" }
                ]
              },
              null
            ]
          },
          checkOutMinutes: {
            $cond: [
              { $ne: ["$pktCheckOut", null] },
              {
                $add: [
                  { $multiply: [{ $hour: "$pktCheckOut" }, 60] },
                  { $minute: "$pktCheckOut" }
                ]
              },
              null
            ]
          }
        }
      },

      /* ===============================
         Worked minutes
      =============================== */
      {
        $addFields: {
          workedMinutes: {
            $cond: [
              {
                $and: [
                  { $ne: ["$checkInMinutes", null] },
                  { $ne: ["$checkOutMinutes", null] }
                ]
              },
              { $subtract: ["$checkOutMinutes", "$checkInMinutes"] },
              null
            ]
          }
        }
      },

      /* ===============================
         ONLY TWO NEW FIELDS
      =============================== */
      {
        $addFields: {
          countLate: {
            $cond: [
              {
                $gt: [
                  "$checkInMinutes",
                  {
                    $add: [
                      {
                        $add: [
                          {
                            $multiply: [
                              { $toInt: { $arrayElemAt: [{ $split: ["$user.shiftIn", ":"] }, 0] } },
                              60
                            ]
                          },
                          { $toInt: { $arrayElemAt: [{ $split: ["$user.shiftIn", ":"] }, 1] } }
                        ]
                      },
                      { $toInt: "$user.lateMark" }
                    ]
                  }
                ]
              },
              1,
              0
            ]
          },

          countHalfDay: {
            $cond: [
              {
                $and: [
                  { $ne: ["$workedMinutes", null] },
                  {
                    $lt: [
                      "$workedMinutes",
                      {
                        $add: [
                          {
                            $divide: [
                              {
                                $subtract: [
                                  {
                                    $add: [
                                      {
                                        $multiply: [
                                          { $toInt: { $arrayElemAt: [{ $split: ["$user.shiftOut", ":"] }, 0] } },
                                          60
                                        ]
                                      },
                                      { $toInt: { $arrayElemAt: [{ $split: ["$user.shiftOut", ":"] }, 1] } }
                                    ]
                                  },
                                  {
                                    $add: [
                                      {
                                        $multiply: [
                                          { $toInt: { $arrayElemAt: [{ $split: ["$user.shiftIn", ":"] }, 0] } },
                                          60
                                        ]
                                      },
                                      { $toInt: { $arrayElemAt: [{ $split: ["$user.shiftIn", ":"] }, 1] } }
                                    ]
                                  }
                                ]
                              },
                              2
                            ]
                          },
                          90 // +1.30 hours rule
                        ]
                      }
                    ]
                  }
                ]
              },
              1,
              0
            ]
          }
        }
      },

      /* ===============================
         ORIGINAL PROJECT (unchanged)
      =============================== */
      {
        $project: {
          _id: 1,
          userId: 1,
          date: 1,
          checkIn: 1,
          checkOut: 1,
          status: 1,
          totalHours: 1,
          countLate: 1,
          countHalfDay: 1,
          "user.firstName": 1,
          "user.lastName": 1,
          "user.jd": 1,
          "user._id": 1
        }
      },

      { $sort: { date: -1 } }
    ]).toArray();

    /* ===============================
       REGULARIZATION (UNCHANGED)
    =============================== */
    const regularization = await regularizationCol.aggregate([
      { 
        $lookup: { 
          from: "users", 
          localField: "userId", 
          foreignField: "_id", 
          as: "user" 
        } 
      },
      { $unwind: "$user" },
      {
        $project: {
          _id: 1,
          userId: 1,
          regularizationdate: 1,
          correctioncategory: 1,
          actualin: 1,
          actualout: 1,
          description: 1,
          status: 1,
          submittedAt: 1,
          "user.firstName": 1,
          "user.lastName": 1,
          "user.jd": 1
        }
      },
      { $sort: { submittedAt: -1 } }
    ]).toArray();

    return new Response(JSON.stringify({ history, regularization }), { status: 200 });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}


export async function POST(req) {
  try {
    await connectToDB();
    const { requestId, status } = await req.json();

    if (!requestId || !status) {
      return new Response(
        JSON.stringify({ error: "requestId and status are required" }),
        { status: 400 }
      );
    }

    const db = mongoose.connection.db;
    const regularizationCol = db.collection("regularization");
    const attendanceCol = db.collection("attendance");

    // 1️⃣ Fetch the regularization request
    const request = await regularizationCol.findOne({
      _id: new mongoose.Types.ObjectId(requestId),
    });

    if (!request) {
      return new Response(
        JSON.stringify({ error: "Request not found" }),
        { status: 404 }
      );
    }

    const userId = request.userId;

    // 2️⃣ Update the request status first
    await regularizationCol.updateOne(
      { _id: request._id },
      { $set: { status } }
    );

    // 3️⃣ If approved → update attendance
    if (status === "Approved") {
      // 🔹 Convert regularizationdate to PKT YYYY-MM-DD string
      const pktDateStr = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Karachi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(request.regularizationdate);

      // 🔹 PKT midnight → UTC Date
      const attendanceDate = new Date(`${pktDateStr}T00:00:00+05:00`);

      // 🔹 Helper: PKT time string → UTC Date
      const buildDateTime = (timeStr) => {
        if (!timeStr) return null;
        return new Date(`${pktDateStr}T${timeStr}:00+05:00`);
      };

      const requestedCheckIn = buildDateTime(request.actualin);
      const requestedCheckOut = buildDateTime(request.actualout);

      // 🔹 Calculate total minutes
      let totalMinutes = 0;
      if (requestedCheckIn && requestedCheckOut) {
        totalMinutes = Math.round(
          (requestedCheckOut.getTime() - requestedCheckIn.getTime()) / 60000
        );
      }

      // 🔹 Prepare attendance record
      const updateData = {
        userId,
        date: attendanceDate,
        status: "Present",
        created_at: new Date(),
      };

      if (request.correctioncategory === "in") {
        updateData.checkIn = requestedCheckIn;
        updateData.checkOut = null;
        updateData.totalHours = 0;
      } else if (request.correctioncategory === "out") {
        updateData.checkOut = requestedCheckOut;
        const existing = await attendanceCol.findOne({ userId, date: attendanceDate });
        if (existing && existing.checkIn) {
          const diff = requestedCheckOut - new Date(existing.checkIn);
          updateData.totalHours = Math.round(diff / 60000);
        }
      } else if (request.correctioncategory === "both") {
        updateData.checkIn = requestedCheckIn;
        updateData.checkOut = requestedCheckOut;
        updateData.totalHours = totalMinutes;
      }

      // 🔹 Upsert attendance record
      await attendanceCol.updateOne(
        { userId, date: attendanceDate },
        { $set: updateData },
        { upsert: true }
      );
    }

    return new Response(JSON.stringify({ message: `Request ${status}` }), { status: 200 });
  } catch (err) {
    console.error("API Error:", err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}
