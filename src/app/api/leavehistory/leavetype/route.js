//app/api/leavehistory/leavetype/route.js

import { NextResponse } from "next/server";
import connectToDB from "@/lib/mongodb";
import mongoose from "mongoose";

export async function GET() {
  try {
    await connectToDB();

    const types = await mongoose.connection.db
      .collection("leavepolicies")
      .find({ status: "active" })
      .project({ _id: 1, name: 1})
      .toArray();

    return NextResponse.json({ success: true, data: types });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, message: "Something went wrong" },
      { status: 500 }
    );
  }
}
