import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    await connectToDB();
    const body = await req.json();

    const { userId, timestamp, action, fetchHistory, fromDate, toDate } = body;

    const attendanceCollection = mongoose.connection.db.collection("attendance");
    const usersCollection = mongoose.connection.db.collection("users");
    const userObjId = new mongoose.Types.ObjectId(userId);

    // ✅ 1. HISTORY FETCH
    if (fetchHistory) {
      const user = await usersCollection.findOne({ _id: userObjId });
      if (!user) return new Response(JSON.stringify({ error: "User not found" }), { status: 404 });

      let match = { userId: userObjId };
      if (fromDate && toDate) {
        const start = new Date(fromDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(toDate);
        end.setHours(23, 59, 59, 999);
        match.date = { $gte: start, $lte: end };
      }

      const history = await attendanceCollection
        .aggregate([
          { $match: match },
          {
            $addFields: {
              pktCheckIn: { $dateAdd: { startDate: "$checkIn", unit: "hour", amount: 5 } },
              pktCheckOut: {
                $cond: [{ $ne: ["$checkOut", null] }, { $dateAdd: { startDate: "$checkOut", unit: "hour", amount: 5 } }, null],
              },
            },
          },
          {
            $addFields: {
              checkInMinutes: { $add: [{ $multiply: [{ $hour: "$pktCheckIn" }, 60] }, { $minute: "$pktCheckIn" }] },
              checkOutMinutes: {
                $cond: [{ $ne: ["$pktCheckOut", null] }, { $add: [{ $multiply: [{ $hour: "$pktCheckOut" }, 60] }, { $minute: "$pktCheckOut" }] }, null],
              },
            },
          },
          {
            $addFields: {
              workedMinutes: {
                $cond: [
                  { $and: [{ $ne: ["$checkOutMinutes", null] }, { $ne: ["$checkInMinutes", null] }] },
                  { $subtract: ["$checkOutMinutes", "$checkInMinutes"] },
                  null,
                ],
              },
            },
          },
          {
            $addFields: {
              countLate: {
                $cond: [
                  { $gt: ["$checkInMinutes", { $add: [{ $add: [{ $multiply: [{ $toInt: { $arrayElemAt: [{ $split: [user.shiftIn, ":"] }, 0] } }, 60] }, { $toInt: { $arrayElemAt: [{ $split: [user.shiftIn, ":"] }, 1] } }] }, { $toInt: user.lateMark }] }] },
                  1, 0,
                ],
              },
              countHalfDay: {
                $cond: [
                  {
                    $and: [
                      { $ne: ["$workedMinutes", null] },
                      { $lt: ["$workedMinutes", { $add: [{ $divide: [{ $subtract: [{ $add: [{ $multiply: [{ $toInt: { $arrayElemAt: [{ $split: [user.shiftOut, ":"] }, 0] } }, 60] }, { $toInt: { $arrayElemAt: [{ $split: [user.shiftOut, ":"] }, 1] } }] }, { $add: [{ $multiply: [{ $toInt: { $arrayElemAt: [{ $split: [user.shiftIn, ":"] }, 0] } }, 60] }, { $toInt: { $arrayElemAt: [{ $split: [user.shiftIn, ":"] }, 1] } }] }] }, 2] }, 90] }] },
                    ],
                  },
                  1, 0,
                ],
              },
            },
          },
          {
            $project: {
              _id: 1,
              userId: 1,
              date: 1,
              checkIn: 1,
              checkOut: 1,
              totalHours: 1,
              actualWork: 1,
              breakTime: 1,
              status: 1,
              created_at: 1,
              updated_at: 1,
              countLate: 1,
              countHalfDay: 1,
            },
          },
          { $sort: { date: -1 } },
        ])
        .toArray();

      return new Response(JSON.stringify(history), { status: 200 });
    }

    // ✅ 2. ATTENDANCE ACTIONS
    if (!userId || !timestamp || !action) {
      return new Response(JSON.stringify({ error: "Missing parameters" }), { status: 400 });
    }

    const eventTime = new Date(timestamp);
    const pktDateStart = new Date(eventTime);
    pktDateStart.setHours(0, 0, 0, 0);

    if (action === "checkin") {
      await attendanceCollection.updateOne(
        { userId: userObjId, date: pktDateStart },
        {
          $setOnInsert: {
            userId: userObjId,
            date: pktDateStart,
            checkIn: eventTime,
            checkOut: null,
            totalHours: 0,
            actualWork: 0,
            breakTime: 0,
            status: "Present",
            created_at: new Date(),
          },
        },
        { upsert: true }
      );
    } 
    else if (action === "break") {
      await attendanceCollection.updateOne(
        { userId: userObjId, date: pktDateStart },
        { $set: { lastBreakStart: eventTime, isOnBreak: true } }
      );
    }
    else if (action === "resume") {
      const record = await attendanceCollection.findOne({ userId: userObjId, date: pktDateStart });
      if (record && record.lastBreakStart) {
        const breakMs = eventTime - new Date(record.lastBreakStart);
        const breakMins = parseFloat((breakMs / 60000).toFixed(2));
        
        await attendanceCollection.updateOne(
          { userId: userObjId, date: pktDateStart },
          { 
            $inc: { breakTime: breakMins },
            $set: { isOnBreak: false, lastBreakStart: null } 
          }
        );
      }
    }
    else if (action === "checkout") {
      const record = await attendanceCollection.findOne({ userId: userObjId, date: pktDateStart });
      if (record && record.checkIn) {
        const totalMs = eventTime - new Date(record.checkIn);
        const totalMins = parseFloat((totalMs / 60000).toFixed(2));
        const totalBreak = record.breakTime || 0;
        const actualMins = Math.max(0, totalMins - totalBreak);

        await attendanceCollection.updateOne(
          { userId: userObjId, date: pktDateStart },
          {
            $set: {
              checkOut: eventTime,
              totalHours: totalMins,
              actualWork: actualMins,
              breakTime: totalBreak,
            },
            // REMOVE TEMPORARY FIELDS ON CHECKOUT
            $unset: { 
              isOnBreak: "", 
              lastBreakStart: "" 
            }
          }
        );
      }
    }

    return new Response(JSON.stringify({ success: true, action }), { status: 200 });
  } catch (err) {
    console.error("API Error:", err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}