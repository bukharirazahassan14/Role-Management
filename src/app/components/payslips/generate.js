"use client";

export default function Generate() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-lg w-full bg-white shadow-xl rounded-2xl p-10 text-center border border-gray-100">
        <h1 className="text-3xl font-bold text-gray-800 mb-4">
          Welcome to the Generate Module
        </h1>

        <p className="text-gray-600 text-lg leading-relaxed">
          Manage monthly payroll, generate payslips, and access invoice history
          for all employees with ease.
        </p>

        <div className="mt-8">
          <button
            className="px-6 py-3 bg-indigo-600 text-white font-medium rounded-xl
                       hover:bg-indigo-700 transition-all shadow-md hover:shadow-lg"
          >
            Get Started
          </button>
        </div>
      </div>
    </div>
  );
}
