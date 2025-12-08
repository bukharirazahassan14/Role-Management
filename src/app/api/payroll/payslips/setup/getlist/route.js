//app/api/payroll/payslips/setup/getlist/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    await connectToDB();

    const results = await mongoose.connection
      .collection("payrollsetup")
      .aggregate([
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user"
          }
        },
        { $unwind: "$user" },

        // Only active users
        {
          $match: {
            "user.isActive": true
          }
        },

        {
          $project: {
            _id: 0,
            id: "$userId",
            name: { $concat: ["$user.firstName", " ", "$user.lastName"] },
            title: "$user.jd"
          }
        }
      ])
      .toArray();

    return new Response(JSON.stringify(results), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    console.error("❌ API Error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500
    });
  }
}
