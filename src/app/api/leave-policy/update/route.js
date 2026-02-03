import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";
import { ObjectId } from "mongodb";

export async function PUT(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) return new Response(JSON.stringify({ error: "ID is required" }), { status: 400 });

    await connectToDB();
    const db = mongoose.connection.db;
    const leavePolicyCollection = db.collection("leavepolicies");

    const body = await req.json();

    const updatePayload = {
      $set: {
        description: body.description,
        calculationMethod: body.calculationMethod,
        activation: body.activation,
        rules: body.rules,
        features: body.features,
        resetConfiguration: body.resetConfiguration,
        applicability: body.applicability,
        effectiveDate: new Date(body.effectiveDate),
        expirationDate: body.expirationDate ? new Date(body.expirationDate) : null,
        updatedAt: new Date(),
      }
    };

    const result = await leavePolicyCollection.updateOne(
      { _id: new ObjectId(id) }, 
      updatePayload
    );

    if (result.matchedCount === 0) {
      return new Response(JSON.stringify({ error: "Policy not found" }), { status: 404 });
    }

    return new Response(JSON.stringify({ success: true, message: "Policy updated" }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return new Response(JSON.stringify({ error: "ID is required" }), { status: 400 });
    }

    await connectToDB();
    const db = mongoose.connection.db;
    const leavePolicyCollection = db.collection("leavepolicies");

    const result = await leavePolicyCollection.deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return new Response(JSON.stringify({ error: "Policy not found" }), { status: 404 });
    }

    return new Response(
      JSON.stringify({ success: true, message: "Policy deleted successfully" }),
      { status: 200 }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return new Response(JSON.stringify({ error: "ID is required" }), { status: 400 });
    }

    await connectToDB();
    const db = mongoose.connection.db;
    const leavePolicyCollection = db.collection("leavepolicies");

    const body = await req.json();
    
    // Validate that we are only receiving status or other partial updates
    if (!body.hasOwnProperty('status')) {
      return new Response(JSON.stringify({ error: "No status provided for update" }), { status: 400 });
    }

    const result = await leavePolicyCollection.updateOne(
      { _id: new ObjectId(id) },
      { 
        $set: { 
          status: body.status,
          updatedAt: new Date() 
        } 
      }
    );

    if (result.matchedCount === 0) {
      return new Response(JSON.stringify({ error: "Policy not found" }), { status: 404 });
    }

    return new Response(
      JSON.stringify({ success: true, message: `Policy status updated to ${body.status}` }),
      { status: 200 }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}