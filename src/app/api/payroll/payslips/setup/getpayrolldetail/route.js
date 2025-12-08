// app/api/payroll/payslips/setup/getpayrolldetail/route.js
import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET(req) {
  try {
    await connectToDB();

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    const yearParam = searchParams.get("year");
    const monthParam = searchParams.get("month");

    if (!userId) {
      return new Response(
        JSON.stringify({ error: "userId parameter is required" }),
        { status: 400 }
      );
    }

    if (!yearParam || !monthParam) {
      return new Response(
        JSON.stringify({ error: "year and month parameters are required" }),
        { status: 400 }
      );
    }

    const objectId = new mongoose.Types.ObjectId(userId);
    const year = parseInt(yearParam, 10);
    const month = parseInt(monthParam, 10) - 1; // JS months are 0-based

    // ===============================
    // Helper: Pakistan timezone dates
    // ===============================
    const getPKDate = (y, m, d) => {
      const pkString = new Date(Date.UTC(y, m, d)).toLocaleString("en-US", {
        timeZone: "Asia/Karachi",
      });
      return new Date(pkString);
    };

    const startDate = getPKDate(year, month, 1); // 1st day of month Pakistan TZ
    const endDate = getPKDate(year, month + 1, 1); // 1st day of next month Pakistan TZ

    // ===============================
    // Fetch payroll
    // ===============================
    const results = await mongoose.connection
      .collection("payrollsetup")
      .aggregate([
        { $match: { userId: objectId } },

        // Lookup monthly payroll first
        {
          $lookup: {
            from: "payrollmonthlysetup",
            let: { uid: "$userId" },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ["$userId", "$$uid"] },
                      { $gte: ["$setupdate", startDate] },
                      { $lt: ["$setupdate", endDate] },
                    ],
                  },
                },
              },
            ],
            as: "monthly",
          },
        },

        // Choose monthly if exists, otherwise fallback to setup
        {
          $project: {
            _id: 0,
            data: {
              $cond: [
                { $gt: [{ $size: "$monthly" }, 0] },
                { $first: "$monthly" },
                {
                  userId: "$userId",
                  basicSalary: "$basicSalary",
                  grossSalary: "$grossSalary",
                  netAmount: "$netAmount",
                  allowances: {
                    $map: {
                      input: { $ifNull: ["$allowances", []] },
                      as: "a",
                      in: {
                        id: "$$a._id",
                        name: "$$a.name",
                        amount: "$$a.amount",
                      },
                    },
                  },
                  deductions: {
                    $map: {
                      input: { $ifNull: ["$deductions", []] },
                      as: "d",
                      in: {
                        id: "$$d._id",
                        name: "$$d.name",
                        amount: "$$d.amount",
                      },
                    },
                  },
                },
              ],
            },
          },
        },
      ])
      .toArray();

    return new Response(JSON.stringify(results[0]?.data || {}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("❌ API Error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}
