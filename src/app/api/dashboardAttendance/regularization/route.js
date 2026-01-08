// app/api/dashboardAttendance/regularization/route.js

import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST() {
  try {
    await connectToDB();

    const regularizationCollection =
      mongoose.connection.db.collection("regularization");

    const result = await regularizationCollection
      .aggregate([
        // 🔹 Only Pending Requests
        { $match: { status: "Pending" } },

        // 🔹 Join User
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: "$user" },

        // 🔹 Normalize IN / OUT to Date (PKT)
        {
          $addFields: {
            inDate: {
              $cond: [
                { $eq: [{ $type: "$actualin" }, "date"] },
                "$actualin",
                {
                  $cond: [
                    { $ne: ["$actualin", null] },
                    {
                      $dateFromString: {
                        dateString: {
                          $concat: [
                            {
                              $dateToString: {
                                date: "$regularizationdate",
                                format: "%Y-%m-%d",
                                timezone: "Asia/Karachi",
                              },
                            },
                            " ",
                            "$actualin",
                          ],
                        },
                        format: "%Y-%m-%d %H:%M",
                        timezone: "Asia/Karachi",
                      },
                    },
                    null,
                  ],
                },
              ],
            },
            outDate: {
              $cond: [
                { $eq: [{ $type: "$actualout" }, "date"] },
                "$actualout",
                {
                  $cond: [
                    { $ne: ["$actualout", null] },
                    {
                      $dateFromString: {
                        dateString: {
                          $concat: [
                            {
                              $dateToString: {
                                date: "$regularizationdate",
                                format: "%Y-%m-%d",
                                timezone: "Asia/Karachi",
                              },
                            },
                            " ",
                            "$actualout",
                          ],
                        },
                        format: "%Y-%m-%d %H:%M",
                        timezone: "Asia/Karachi",
                      },
                    },
                    null,
                  ],
                },
              ],
            },
          },
        },

        // 🔹 Extract PKT Parts
        {
          $addFields: {
            inParts: {
              $cond: [
                { $ne: ["$inDate", null] },
                { $dateToParts: { date: "$inDate", timezone: "Asia/Karachi" } },
                null,
              ],
            },
            outParts: {
              $cond: [
                { $ne: ["$outDate", null] },
                { $dateToParts: { date: "$outDate", timezone: "Asia/Karachi" } },
                null,
              ],
            },
          },
        },

        // 🔹 Final Response
        {
          $project: {
            _id: 0,
            id: "$_id",
            userId: "$user._id",
            name: { $concat: ["$user.firstName", " ", "$user.lastName"] },
            date: {
              $dateToString: {
                date: "$regularizationdate",
                format: "%Y-%m-%d",
                timezone: "Asia/Karachi",
              },
            },

            // 🔹 Fixed Details with proper PKT 12h formatting
            details: {
              $cond: [
                { $eq: ["$correctioncategory", "both"] },
                {
                  $concat: [
                    "both : ",
                    // IN
                    {
                      $concat: [
                        {
                          $toString: {
                            $cond: [
                              { $eq: ["$inParts.hour", 0] },
                              12,
                              {
                                $cond: [
                                  { $gt: ["$inParts.hour", 12] },
                                  { $subtract: ["$inParts.hour", 12] },
                                  "$inParts.hour",
                                ],
                              },
                            ],
                          },
                        },
                        ":",
                        {
                          $cond: [
                            { $lt: ["$inParts.minute", 10] },
                            { $concat: ["0", { $toString: "$inParts.minute" }] },
                            { $toString: "$inParts.minute" },
                          ],
                        },
                        " ",
                        { $cond: [{ $gte: ["$inParts.hour", 12] }, "PM", "AM"] },
                      ],
                    },
                    " - ",
                    // OUT
                    {
                      $concat: [
                        {
                          $toString: {
                            $cond: [
                              { $eq: ["$outParts.hour", 0] },
                              12,
                              {
                                $cond: [
                                  { $gt: ["$outParts.hour", 12] },
                                  { $subtract: ["$outParts.hour", 12] },
                                  "$outParts.hour",
                                ],
                              },
                            ],
                          },
                        },
                        ":",
                        {
                          $cond: [
                            { $lt: ["$outParts.minute", 10] },
                            { $concat: ["0", { $toString: "$outParts.minute" }] },
                            { $toString: "$outParts.minute" },
                          ],
                        },
                        " ",
                        { $cond: [{ $gte: ["$outParts.hour", 12] }, "PM", "AM"] },
                      ],
                    },
                  ],
                },
                // 🔹 Single IN or OUT
                {
                  $concat: [
                    "$correctioncategory",
                    " : ",
                    {
                      $cond: [
                        { $eq: ["$correctioncategory", "in"] },
                        {
                          $concat: [
                            {
                              $toString: {
                                $cond: [
                                  { $eq: ["$inParts.hour", 0] },
                                  12,
                                  {
                                    $cond: [
                                      { $gt: ["$inParts.hour", 12] },
                                      { $subtract: ["$inParts.hour", 12] },
                                      "$inParts.hour",
                                    ],
                                  },
                                ],
                              },
                            },
                            ":",
                            {
                              $cond: [
                                { $lt: ["$inParts.minute", 10] },
                                { $concat: ["0", { $toString: "$inParts.minute" }] },
                                { $toString: "$inParts.minute" },
                              ],
                            },
                            " ",
                            { $cond: [{ $gte: ["$inParts.hour", 12] }, "PM", "AM"] },
                          ],
                        },
                        {
                          $concat: [
                            {
                              $toString: {
                                $cond: [
                                  { $eq: ["$outParts.hour", 0] },
                                  12,
                                  {
                                    $cond: [
                                      { $gt: ["$outParts.hour", 12] },
                                      { $subtract: ["$outParts.hour", 12] },
                                      "$outParts.hour",
                                    ],
                                  },
                                ],
                              },
                            },
                            ":",
                            {
                              $cond: [
                                { $lt: ["$outParts.minute", 10] },
                                { $concat: ["0", { $toString: "$outParts.minute" }] },
                                { $toString: "$outParts.minute" },
                              ],
                            },
                            " ",
                            { $cond: [{ $gte: ["$outParts.hour", 12] }, "PM", "AM"] },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          },
        },
      ])
      .toArray();

    return new Response(JSON.stringify(result), { status: 200 });
  } catch (err) {
    console.error("REGULARIZATION API ERROR:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}
