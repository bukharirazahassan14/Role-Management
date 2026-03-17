//api/leave-policy/getactiveusers/route.js
import connectToDB from "@/lib/mongodb";
import User from "@/models/User.js";

export async function GET(req) {
  try {
    await connectToDB();

    // Fetching only necessary fields for performance
    const users = await User.find({ isActive: true }, "firstName lastName _id").lean();

    const formatted = users.map((u) => ({
      id: u._id.toString(),
      fullName: `${u.firstName} ${u.lastName}`,
    }));

    return new Response(JSON.stringify(formatted), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}