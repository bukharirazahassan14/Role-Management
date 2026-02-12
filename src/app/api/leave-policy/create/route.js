//app/api/leave-policy/create/route.js
import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function POST(req) {
  try {
    // 1️⃣ Connect DB
    await connectToDB();
    const db = mongoose.connection.db;
    const leavePolicyCollection = db.collection("leavepolicies");

    // 2️⃣ Read body
    const body = await req.json();

    const {
      name,
      code,
      type,
      description,
      calculationMethod,
      activation,
      rules,
      features,
      resetConfiguration,
      applicability,
      effectiveDate,
      expirationDate,
    } = body;

    // 3️⃣ Basic validation
    if (!name || !calculationMethod || !effectiveDate) {
      return new Response(
        JSON.stringify({
          error:
            "Missing required fields: name, calculationMethod, effectiveDate",
        }),
        { status: 400 },
      );
    }

    // 4️⃣ Normalize code
    const normalizedCode = code?.trim() || null;

    // 5️⃣ Duplicate code check (ONLY if code exists)
    if (normalizedCode) {
      const existingCode = await leavePolicyCollection.findOne({
        code: normalizedCode,
      });

      if (existingCode) {
        return new Response(
          JSON.stringify({ error: "Leave code already exists" }),
          { status: 409 },
        );
      }
    }

    // 6️⃣ Build document
    const policyPayload = {
      name: name.trim(),
      code: normalizedCode,
      type,
      description,
      calculationMethod,

      activation: {
        value: Number(activation?.value || 0),
        unit: activation?.unit || "days",
        from: activation?.from || "date_of_joining",
      },

      rules: {
        ...(rules?.standard && {
          standard: {
            allowance: Number(rules.standard.allowance),
            cycle: rules.standard.cycle,
          },
        }),

        ...(rules?.experienceSlabs && {
          experienceSlabs: rules.experienceSlabs.map((slab) => ({
            minYears: Number(slab.minYears),
            maxYears: Number(slab.maxYears),
            grantAmount: Number(slab.grantAmount),
          })),
        }),

        ...(rules?.grant && {
          grant: {
            grantAmount: Number(rules.grant.grantAmount),
            minTenureToClaim: Number(rules.grant.minTenureToClaim),
          },
        }),

        ...(rules?.attendance && {
          attendance: {
            grantAmount: Number(rules.attendance.grantAmount),
            threshold: Number(rules.attendance.threshold),
          },
        }),
      },

      features: {
        allowHalfDay: Boolean(features?.allowHalfDay),
        allowShortLeave: Boolean(features?.allowShortLeave),
      },

      resetConfiguration: {
        isEnabled: Boolean(resetConfiguration?.isEnabled),
        cycle: resetConfiguration?.cycle || "yearly",
        resetDay: resetConfiguration?.resetDay || "last day",
        resetMonth: resetConfiguration?.resetMonth || "December",
        carryForward: Boolean(resetConfiguration?.carryForward),
        encashment: Boolean(resetConfiguration?.encashment),
      },

      applicability: applicability || "all",

      effectiveDate: new Date(effectiveDate),
      expirationDate: expirationDate ? new Date(expirationDate) : null,

      status: "active",
      createdAt: new Date(),
    };

    // 7️⃣ Insert
    const result = await leavePolicyCollection.insertOne(policyPayload);

    return new Response(
      JSON.stringify({
        success: true,
        id: result.insertedId, // ✅ now defined
        message: "Leave policy created successfully",
      }),
      { status: 201 },
    );
  } catch (err) {
    console.error("Leave Policy Create Error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
}
