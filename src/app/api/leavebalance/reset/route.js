import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";
import { ObjectId } from "mongodb";

export async function PUT(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return new Response(
        JSON.stringify({ error: "Policy ID is required" }),
        { status: 400 }
      );
    }

    await connectToDB();
    const db = mongoose.connection.db;

    const leavePolicyCollection = db.collection("leavepolicies");
    const leaveBalanceCollection = db.collection("leavebalance");
    const leaveTrailCollection = db.collection("leavetrails");

    const policyId = new ObjectId(id);

    // 1️⃣ Get Policy
    const policy = await leavePolicyCollection.findOne({ _id: policyId });

    if (!policy) {
      return new Response(
        JSON.stringify({ error: "Policy not found" }),
        { status: 404 }
      );
    }

    const {
      applicability,
      selectedUsers = [],
      resetConfiguration = {}
    } = policy;

    const { carryForward, cycle, resetDate } = resetConfiguration;

    // 2️⃣ Build filter
    let balanceFilter = { leavePolicyId: id };

    if (applicability === "specific") {
      balanceFilter.employeeId = { $in: selectedUsers };
    }

    // 3️⃣ Get balances
    const balances = await leaveBalanceCollection
      .find(balanceFilter)
      .toArray();

    let affectedEmployees = 0;

    for (const balance of balances) {
      const openingBalance = balance.openingBalance || 0;

      // ✅ accrued update
      const newAccrued = 0;

      // ✅ reset used & adjusted
      const newUsed = 0;
      const newAdjusted = 0;

      // ✅ ✅ FINAL CORRECT LOGIC (YOUR RULE)
      let newCurrentBalance;

      if (carryForward === false) {
        newCurrentBalance = openingBalance;
      } else {
        newCurrentBalance =
          (balance.currentBalance || 0) + openingBalance;
      }

      // Update balance
      await leaveBalanceCollection.updateOne(
        { _id: balance._id },
        {
          $set: {
            accrued: newAccrued,
            used: newUsed,
            adjusted: newAdjusted,
            currentBalance: newCurrentBalance,
            updatedAt: new Date(),
          },
        }
      );

      // Insert trail
      await leaveTrailCollection.insertOne({
        employeeId: balance.employeeId,
        leavePolicyId: balance.leavePolicyId,
        action: "Reset Policy",
        value: newCurrentBalance,
        remarks: "Reset Balance",
        performedBy: "ADMIN",
        createdAt: new Date(),
      });

      affectedEmployees++;
    }

    // 4️⃣ Update reset date
    let newResetDate = new Date(resetDate);

    if (cycle === "yearly") {
      newResetDate.setFullYear(newResetDate.getFullYear() + 1);
    } else if (cycle === "monthly") {
      newResetDate.setMonth(newResetDate.getMonth() + 1);
    }

    await leavePolicyCollection.updateOne(
      { _id: policyId },
      {
        $set: {
          "resetConfiguration.resetDate": newResetDate,
          updatedAt: new Date(),
        },
      }
    );

    return new Response(
      JSON.stringify({
        success: true,
        message: "Leave balances reset successfully",
        affectedEmployees,
        nextResetDate: newResetDate,
      }),
      { status: 200 }
    );

  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500 }
    );
  }
}