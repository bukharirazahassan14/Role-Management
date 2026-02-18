//app/api/leaveallowance/route.js

/*
===========================================================
📌 LEAVE ALLOWANCE UPDATE FORMULAS
===========================================================

1️⃣ Difference Formula:
   difference = newAllowance - oldAllowance

2️⃣ Adjusted Balance Formula:
   newAdjusted = existingAdjusted + difference

3️⃣ Current Balance Formula:
   currentBalance =
       openingBalance
     + accrued
     + newAdjusted
     - used

4️⃣ Business Logic:
   - When allowance increases → difference is positive
   - When allowance decreases → difference is negative
   - Trail entry is created for each affected employee
   - Policy allowance is updated first
   - Then all employee balances are recalculated

===========================================================
*/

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

    const body = await req.json();
    const { newAllowance } = body;

    if (newAllowance === undefined || newAllowance < 0) {
      return new Response(
        JSON.stringify({ error: "Valid newAllowance is required" }),
        { status: 400 }
      );
    }

    await connectToDB();
    const db = mongoose.connection.db;

    const leavePolicyCollection = db.collection("leavepolicies");
    const leaveBalanceCollection = db.collection("leavebalance");
    const leaveTrailCollection = db.collection("leavetrails");

    const policyId = new ObjectId(id);

    // 1️⃣ Get existing policy
    const policy = await leavePolicyCollection.findOne({ _id: policyId });

    if (!policy) {
      return new Response(
        JSON.stringify({ error: "Policy not found" }),
        { status: 404 }
      );
    }

    const oldAllowance = policy.rules?.standard?.allowance || 0;

    // Formula 1
    const difference = newAllowance - oldAllowance;

    // 🔒 Early exit if no change
    if (difference === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: "No allowance change detected",
          oldAllowance,
          newAllowance,
          difference,
          affectedEmployees: 0,
        }),
        { status: 200 }
      );
    }

    // 2️⃣ Update leave policy
    await leavePolicyCollection.updateOne(
      { _id: policyId },
      {
        $set: {
          "rules.standard.allowance": newAllowance,
          updatedAt: new Date(),
        },
      }
    );

    // 3️⃣ Get all leave balances under this policy
    const balances = await leaveBalanceCollection
      .find({ leavePolicyId: id })
      .toArray();

    for (const balance of balances) {

      // Formula 2
      const newAdjusted = (balance.adjusted || 0) + difference;

      // Formula 3
      const newCurrentBalance =
        (balance.openingBalance || 0) +
        (balance.accrued || 0) +
        newAdjusted -
        (balance.used || 0);

      // Update balance
      await leaveBalanceCollection.updateOne(
        { _id: balance._id },
        {
          $set: {
            adjusted: newAdjusted,
            currentBalance: newCurrentBalance,
            updatedAt: new Date(),
          },
        }
      );

      // Insert leave trail
      await leaveTrailCollection.insertOne({
        employeeId: balance.employeeId,
        leavePolicyId: balance.leavePolicyId,
        action: "Allowance Updated",
        value: difference,
        remarks: `Allowance changed from ${oldAllowance} to ${newAllowance}`,
        performedBy: "ADMIN",
        createdAt: new Date(),
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Allowance updated successfully",
        oldAllowance,
        newAllowance,
        difference,
        affectedEmployees: balances.length,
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
