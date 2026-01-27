"use client";

import { useState } from "react";
import { Mail, BellRing, ArrowLeft } from "lucide-react"; // added ArrowLeft icon
import { useRouter } from "next/navigation"; // added router for navigation

export default function ForgotPassword() {
  const router = useRouter(); // Initialize router
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  // ✅ Single state to handle all processing actions
  const [processing, setProcessing] = useState({ id: null, action: null });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // ✅ Set processing state (using "forgot" as a generic ID)
    setProcessing({ id: "forgot", action: "submitting" });

    try {
      const res = await fetch("/api/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      setMessage(data.message);
    } catch (error) {
      setMessage("❌ Something went wrong. Please try again.");
    } finally {
      // ✅ Reset processing state
      setProcessing({ id: null, action: null });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-100 via-white to-indigo-50">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-2xl">
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="bg-indigo-100 p-4 rounded-full shadow-md">
            <BellRing className="h-10 w-10 text-indigo-600" />
          </div>
        </div>

        {/* Title */}
        <h2 className="text-2xl font-bold text-center text-gray-800 mb-2">
          Forgot Password?
        </h2>
        <p className="text-center text-gray-500 mb-6 text-sm">
          Enter your email, and we’ll notify the administrator to help you reset
          your password.
        </p>

        {/* Message */}
        {message && (
          <div
            className={`mb-4 text-center text-sm font-medium ${
              message.startsWith("✅")
                ? "text-green-600"
                : "text-red-500"
            }`}
          >
            {message}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="email"
              placeholder="you@example.com"
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg shadow-sm 
                         focus:ring-2 focus:ring-indigo-400 focus:outline-none bg-white text-gray-900"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={processing.action === "submitting"}
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={processing.action === "submitting"}
            className={`w-full py-3 rounded-lg font-semibold shadow-md transition-all flex items-center justify-center gap-2
                       ${processing.action === "submitting" 
                          ? "bg-indigo-400 cursor-not-allowed text-white" 
                          : "bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"}`}
          >
            {processing.action === "submitting" ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing...
              </>
            ) : (
              "Notify Admin"
            )}
          </button>

          {/* ✅ New "Go to Login" Button */}
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="w-full py-3 rounded-lg font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition flex items-center justify-center gap-2 border border-indigo-100 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Login
          </button>
        </form>
      </div>
    </div>
  );
}