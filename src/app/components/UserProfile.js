"use client";

import { useEffect, useState, useMemo, useCallback, memo } from "react";
import { useRouter } from "next/navigation";
import {
  Mail,
  Phone,
  Briefcase,
  User,
  Clock,
  Calendar,
  Shield,
  Tag,
  UserCheck,
  FileText,
  Paperclip,
  Star,
  TrendingUp,
  Lock,
  DollarSign,
  Banknote,
  Timer,
} from "lucide-react";

import { Doughnut, Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement, // Needed for Doughnut
  Tooltip,
  Legend,
  Title,
  CategoryScale, // Needed for Bar
  LinearScale, // Needed for Bar
  BarElement, // Needed for Bar
} from "chart.js";

const generateYearOptions = () => {
  const currentYear = new Date().getFullYear();

  // Set the range based on current year and 10 years back
  const yearsBack = 10;

  // Start year is 10 years ago (e.g., 2025 - 10 = 2015)
  const startYear = currentYear - yearsBack;

  // End year is the current year
  const endYear = currentYear;

  const years = [];

  // Generate the array from 2015 up to 2025 (in ascending order)
  for (let y = startYear; y <= endYear; y++) {
    years.push(y);
  }

  // Reverse the array to show the newest year first (2025, 2024, ..., 2015)
  return years.reverse();
};

// ✅ Register ALL chart types used in this file
ChartJS.register(
  ArcElement, // For Doughnut chart
  Tooltip,
  Legend,
  Title,
  CategoryScale, // For Bar chart X axis
  LinearScale, // For Bar chart Y axis
  BarElement, // For rendering bars
);
const COLORS = [
  "#FF6384",
  "#36A2EB",
  "#FFCE56",
  "#4BC0C0",
  "#9966FF",
  "#FF9F40",
  "#C9CBCE",
  "#A3B18A",
  "#588157",
  "#38A3A5",
  "#7678ED",
  "#F79F79",
];

// --- Helper to parse JWT ---
function parseJwt(token) {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join(""),
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

// --- MonthlyRatingPieChart Component ---
const MonthlyRatingPieChart = ({ monthlyRatings = [], selectedYear }) => {
  // ✅ Chart data
  const data = useMemo(
    () => ({
      labels: monthlyRatings.map((m) => m.month),
      datasets: [
        {
          data: Array(monthlyRatings.length).fill(1), // all slices same size
          backgroundColor: COLORS,
          hoverBackgroundColor: COLORS.map((c) => c + "AA"),
          borderWidth: 1,
        },
      ],
    }),
    [monthlyRatings],
  );

  // ✅ Tooltip
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    layout: {
      padding: 30, // adds padding around the pie
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const month = monthlyRatings[ctx.dataIndex]?.month ?? "";
            const rating = monthlyRatings[ctx.dataIndex]?.rating ?? 0;
            // Always format rating to two decimal places
            return `${month}: ${rating.toFixed(2)}`;
          },
        },
      },
    },
    cutout: "60%", // increase cutout for smaller pie
  };

  // ✅ Slice labels
  const sliceLabelPlugin = useMemo(
    () => ({
      id: "sliceLabelPlugin",
      afterDraw(chart) {
        if (!monthlyRatings?.length) return;

        const { ctx } = chart;
        const meta = chart.getDatasetMeta(0);
        if (!meta?.data) return;

        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        meta.data.forEach((arc, i) => {
          const rating = monthlyRatings[i]?.rating ?? 0;
          const monthLabel = monthlyRatings[i]?.month || "";
          const angle = (arc.startAngle + arc.endAngle) / 2;

          // --- Draw rating inside slice
          const innerRadius =
            arc.innerRadius + (arc.outerRadius - arc.innerRadius) * 0.45; // move closer to center
          const innerX = arc.x + Math.cos(angle) * innerRadius;
          const innerY = arc.y + Math.sin(angle) * innerRadius;

          ctx.font = "bold 12px sans-serif";
          ctx.fillStyle = "#000";
          ctx.fillText(rating.toFixed(2), innerX, innerY + 1); // slight y-shift for centering

          // --- Draw month label closer to the slice to avoid clipping
          const outerRadius = arc.outerRadius + 15; // increased distance for labels
          const outerX = arc.x + Math.cos(angle) * outerRadius;
          const outerY = arc.y + Math.sin(angle) * outerRadius;

          ctx.font = "10px sans-serif";
          ctx.fillStyle = "#4B5563"; // gray text
          ctx.fillText(monthLabel, outerX, outerY);
        });

        ctx.restore();
      },
    }),
    [monthlyRatings],
  );

  // ✅ Center year text
  const centerTextPlugin = useMemo(
    () => ({
      id: "centerTextPlugin",
      afterDraw(chart) {
        const { ctx, chartArea } = chart;
        const centerX = chartArea.left + chartArea.width / 2;
        const centerY = chartArea.top + chartArea.height / 2;

        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "600 24px Inter, sans-serif";
        ctx.fillStyle = "#4F46E5";
        ctx.fillText(String(selectedYear), centerX, centerY);
        ctx.restore();
      },
    }),
    [selectedYear],
  );

  // ✅ Add key to force re-render on data or year change
  return (
    <Doughnut
      key={selectedYear + monthlyRatings.map((r) => r.rating).join(",")}
      data={data}
      options={options}
      plugins={[sliceLabelPlugin, centerTextPlugin]}
    />
  );
};

// --- UserProfile Page ---
const availableYears = [2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030];

const Image = ({ src, alt, width, height, className, onError }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img
    src={src}
    alt={alt}
    width={width}
    height={height}
    className={className}
    onError={onError}
    style={{ objectFit: "cover" }}
  />
);

// --- Image Helpers (Required Constants and Functions) ---
const DEFAULT_AVATAR = "/avatar.png";

const getUserImagePath = (userId) => {
  return `/uploads/profiles/${userId}.png`;
};

const handleImageError = (e) => {
  e.target.onerror = null;
  e.target.src = DEFAULT_AVATAR;
};

// 1. MONTH TOGGLE HELPER (Defined outside or just before the main function)
const MonthToggle = ({ monthName, monthNumber, isSelected, onClick }) => {
  // Added flex items-center justify-center for centered text
  const baseClasses =
    "px-3 py-1 text-xs font-semibold rounded-full shadow-inner transition-all duration-200 ease-in-out cursor-pointer flex-shrink-0 flex items-center justify-center";

  const activeClasses =
    "bg-indigo-600 text-white shadow-xl shadow-indigo-300/50 transform scale-105";
  const inactiveClasses =
    "bg-gray-100 text-gray-600 hover:bg-indigo-50 hover:text-indigo-600 shadow-md border border-gray-200";

  return (
    <div
      onClick={() => onClick(monthNumber)}
      className={`${baseClasses} ${
        isSelected ? activeClasses : inactiveClasses
      }`}
    >
      {monthName}
    </div>
  );
};

// 2. YEAR AVERAGE RATING CARD (Defined outside or just before the main function)
// Use memo for performance
const YearAvgRatingCard = memo(
  ({ avgRating, selectedYear, selectedMonths, onMonthSelect }) => {
    const ratingValue = parseFloat(avgRating);
    const percentage = (ratingValue / 5) * 100;

    const months = [
      { name: "Jan", num: 1 },
      { name: "Feb", num: 2 },
      { name: "Mar", num: 3 },
      { name: "Apr", num: 4 },
      { name: "May", num: 5 },
      { name: "Jun", num: 6 },
      { name: "Jul", num: 7 },
      { name: "Aug", num: 8 },
      { name: "Sep", num: 9 },
      { name: "Oct", num: 10 },
      { name: "Nov", num: 11 },
      { name: "Dec", num: 12 },
    ];

    return (
      <div className="cursor-default select-none p-6 bg-white rounded-xl shadow-lg border border-gray-100 h-full flex flex-col justify-between">
        {/* HEADER SECTION: Title and Month Toggles */}
        <div className="mb-6">
          {/* Title */}
          <div className="flex items-center justify-center mb-4 text-center pb-3 border-b border-gray-100">
            <Star className="w-6 h-6 mr-2 text-yellow-500 fill-yellow-400" />
            <h2 className="text-xl font-bold text-gray-800">Year AVG Rating</h2>
          </div>

          {/* Grid Layout: 6 columns for 2 rows of buttons */}
          <div className="grid grid-cols-6 gap-2">
            {months.map((month) => (
              <MonthToggle
                key={month.num}
                monthName={month.name}
                monthNumber={month.num}
                // Check if the month number is IN the array of selected months
                isSelected={selectedMonths.includes(month.num)}
                onClick={onMonthSelect}
              />
            ))}
          </div>
        </div>

        {/* Metric Display */}
        <div className="flex flex-col items-center flex-grow mt-15">
          <div className="flex items-baseline gap-2">
            <span className="text-7xl font-extrabold text-indigo-600 leading-none">
              {avgRating}
            </span>
            <span className="text-2xl text-gray-500">/ 5.0</span>
          </div>
          <p className="mt-2 text-base text-gray-500 font-medium text-center">
            Performance Score for **{selectedYear}**
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mt-8">
          <div className="flex justify-between text-sm font-medium text-gray-600 mb-1">
            <span>Overall Progress</span>
            <span className="text-indigo-600">{percentage.toFixed(0)}%</span>
          </div>
          <div className="relative w-full h-3 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="absolute top-0 left-0 h-3 rounded-full bg-gradient-to-r from-indigo-500 to-blue-400 shadow-md transition-all duration-700 ease-out"
              style={{ width: `${percentage}%` }}
            ></div>
          </div>
        </div>
      </div>
    );
  },
);
YearAvgRatingCard.displayName = "YearAvgRatingCard";

export default function UserProfile({ searchParams }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [monthlyRatings, setMonthlyRatings] = useState([]);
  const [incrementState, setIncrementState] = useState(0);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(true);
  const [originalUser, setOriginalUser] = useState(null);
  const availableYears = useMemo(generateYearOptions, []);
  const [role, setRole] = useState("");
  const [permissions, setPermissions] = useState({
    applyIncrement: false,
  });

  // ✅ Fetch and set permissions from userAccess
 useEffect(() => {
  const savedRole = localStorage.getItem("userRole");
  setRole(savedRole || "");
  const accessData = JSON.parse(localStorage.getItem("userAccess") || "{}");
  const formAccess = accessData.formAccess || [];

  const activeFormId = localStorage.getItem("activeForm");

  // ✅ Extract userId from accessData
  if (accessData.userId) {
    // Logic for userId if needed
  } else {
    console.warn("⚠️ No userId found in userAccess data.");
  }

  if (!activeFormId || formAccess.length === 0) {
    console.warn("⚠️ No form access data found for this user.");
    return;
  }

  const currentForm = formAccess.find(
    (f) => String(f.formId) === String(activeFormId)
  );

  if (currentForm) {
    if (currentForm.fullAccess) {
      setPermissions({
        applyIncrement: true,
        edit: true, // ✅ Full access grants edit permission
      });
    } else if (currentForm.partialAccess?.enabled) {
      const perms = currentForm.partialAccess.permissions || {};
      setPermissions({
        applyIncrement: perms.applyIncrement || false,
        edit: perms.edit || false, // ✅ Set edit permission based on partialAccess
      });
    } else {
      setPermissions({
        applyIncrement: false,
        edit: false,
      });
    }
  } else {
    console.warn("⚠️ No matching form access found.");
  }
}, []);

  const isSuperAdmin = role === "Super Admin";
  // Example usage
  const canApplyIncrement = permissions.applyIncrement;

  const currentMonth = new Date().getMonth() + 1;
  // State initialized with the current month selected by default
  const [selectedMonths, setSelectedMonths] = useState([currentMonth]);

  // Handler for toggling month selection (useCallback for stability)
  const handleMonthSelect = useCallback((monthNumber) => {
    setSelectedMonths((prevMonths) => {
      if (prevMonths.includes(monthNumber)) {
        // Remove month if already present
        return prevMonths.filter((m) => m !== monthNumber);
      } else {
        // Add month if not present
        return [...prevMonths, monthNumber];
      }
    });
  }, []);

  // Helper function to map month number (1-12) to month name ('Jan', 'Feb', etc.)
  const getMonthName = (monthNum) => {
    const date = new Date(2000, monthNum - 1, 1);
    return date.toLocaleString("en-US", { month: "short" });
  };

  // Calculation of the average rating for the selected months
  const selectedMonthsAvgRating = useMemo(() => {
    if (
      !monthlyRatings ||
      monthlyRatings.length === 0 ||
      selectedMonths.length === 0
    ) {
      return (0).toFixed(2);
    }

    const selectedMonthNames = selectedMonths.map(getMonthName);

    let totalRating = 0;
    let validMonthsCount = 0;

    monthlyRatings.forEach((m) => {
      if (selectedMonthNames.includes(m.month)) {
        totalRating += m.rating || 0;
        validMonthsCount++;
      }
    });

    if (validMonthsCount === 0) {
      return (0).toFixed(2);
    }

    const average = totalRating / validMonthsCount;
    return average.toFixed(2);
  }, [monthlyRatings, selectedMonths]);

  // --- Fetch monthly ratings from API ---
  const fetchMonthlyRatings = useCallback(async (userID, year) => {
    if (!userID) return;
    try {
      const res = await fetch(
        `/api/weeklyevaluation/monthlyRatingAvg?userId=${userID}&year=${year}`,
      );
      if (!res.ok) {
        setMonthlyRatings([]);
        return;
      }
      const apiData = await res.json();

      console.log("apiData>>>", apiData); // Keep for debugging if needed

      // Ensure 12 months
      const monthNames = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ];
      const filledData = monthNames.map((m) => {
        const found = apiData.find((d) => d.month === m);
        // Ensure rating is treated as a number, defaulting to 0
        return { month: m, rating: found?.rating ? Number(found.rating) : 0 };
      });

      setMonthlyRatings(filledData);
    } catch {
      setMonthlyRatings([]);
    }
  }, []);

  // --- Fetch user & files ---
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    const payload = parseJwt(token);
    if (!payload || payload.exp < Math.floor(Date.now() / 1000)) {
      localStorage.removeItem("token");
      router.push("/login");
      return;
    }

    const userID = searchParams?.userID || payload.userId;

    async function fetchData() {
      try {
        const [userRes, filesRes] = await Promise.all([
          fetch(`/api/users/profile?userID=${userID}`),
          fetch(`/api/files?userId=${userID}`),
        ]);

        const userData = await userRes.json();
        const filesData = await filesRes.json();

        setUser(userData);
        setOriginalUser(userData);

        setFiles(filesData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [router, searchParams]);

  // ✅ Fetch ratings when user or year changes
  useEffect(() => {
    if (user) fetchMonthlyRatings(user._id, selectedYear);
  }, [user, selectedYear, fetchMonthlyRatings]);

  // ✅ Compute total eligible increment based on each month's rating
  useEffect(() => {
    if (!monthlyRatings || monthlyRatings.length === 0) {
      setIncrementState(0);
      return;
    }

    const getIncrementValue = (rating) => {
      if (rating <= 1) return 0;
      if (rating <= 2) return 0.5;
      if (rating <= 3) return 1;
      if (rating <= 4) return 1.5;
      if (rating <= 5) return 2;
      return 0;
    };

    let totalIncrement = 0;

    monthlyRatings.forEach((m) => {
      if (m.rating > 0) {
        totalIncrement += getIncrementValue(m.rating);
      }
    });

    setIncrementState(totalIncrement);
  }, [monthlyRatings]);

  if (loading || !user)
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <p className="text-gray-700">
          {loading ? "Loading profile..." : "Profile Not Found"}
        </p>
      </div>
    );

  const YearlyIncrementCard = ({ incrementState, selectedYear }) => {
    const eligible = incrementState > 0;

    return (
      <div className="cursor-default select-none cursor-default select-none p-6 bg-white rounded-xl shadow-lg border border-gray-100 h-full flex flex-col justify-between">
        {/* Header */}
        <div className="flex items-center justify-center mb-6 text-center pb-3 border-b border-gray-100">
          <TrendingUp
            className={`w-6 h-6 mr-2 ${
              eligible ? "text-green-600" : "text-red-500"
            }`}
          />
          <h2 className="text-xl font-bold text-gray-800">
            Eligible for Increment
          </h2>
        </div>

        {/* Increment Display */}
        <div className="flex flex-col items-center justify-center flex-grow">
          <span
            className={`text-6xl font-extrabold ${
              eligible ? "text-green-600" : "text-red-500"
            }`}
          >
            {eligible ? `${incrementState.toFixed(1)}%` : "NO"}
          </span>
          <p className="mt-2 text-base text-gray-500 font-medium">
            Total Annual Increment based on Monthly Ratings
          </p>
          <p className="text-sm text-gray-400 mt-1">
            Performance Year: {selectedYear}
          </p>
        </div>

        {/* Footer / Status */}
        <div className="mt-6 border-t border-gray-100 pt-3 text-center">
          {eligible ? (
            <p className="text-green-700 font-medium">
              ✅ Eligible for yearly increment
            </p>
          ) : (
            <p className="text-red-600 font-medium">
              ❌ Not eligible for increment
            </p>
          )}
        </div>
      </div>
    );
  };

  const handleFieldChange = (field, value) => {
    setUser((prev) => ({ ...prev, [field]: value }));
  };

  // --- Save to server on blur only if value changed
  const handleFieldBlur = async (field, value) => {
    if (!originalUser) return;

    // Only update if value actually changed
    if (value === originalUser[field]) return;

    try {
      const res = await fetch(`/api/users/profile/?userID=${user._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");

      setMessage("User updated successfully!");
      setSuccess(true);

      // Update originalUser so next edits are compared correctly
      setOriginalUser((prev) => ({ ...prev, [field]: value }));

      setTimeout(() => setMessage(""), 4000);
    } catch (err) {
      console.error(err);
      setMessage(err.message || "Failed to update user");
      setSuccess(false);
      setTimeout(() => setMessage(""), 4000);
    }
  };

  const calculateTenure = (joiningDate) => {
    if (!joiningDate) return "";

    const start = new Date(joiningDate);
    const now = new Date();

    let years = now.getFullYear() - start.getFullYear();
    let months = now.getMonth() - start.getMonth();
    let days = now.getDate() - start.getDate();

    if (days < 0) {
      months--;
      const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      days += prevMonth.getDate();
    }

    if (months < 0) {
      years--;
      months += 12;
    }

    return `${years} Years, ${months} Months, ${days} Days`;
  };

  return (
    <div className="cursor-default select-none min-h-screen bg-gray-50 p-4 lg:p-6 font-sans">
      {/* ✅ Toast Message */}
      {message && (
        <div className="fixed top-5 right-5 z-50">
          <div
            className={`px-4 py-2 rounded shadow-lg text-white ${
              success ? "bg-green-500" : "bg-red-500"
            }`}
          >
            {message}
          </div>
        </div>
      )}

      {/* Top Section */}
      <div className="cursor-default select-none bg-white rounded-2xl shadow-xl p-6 mb-8 flex flex-col lg:flex-row items-center lg:items-start justify-between gap-6">
        <div className="flex items-center space-x-6">
          {/* ✅ User Image (with graceful fallback) */}
          <div className="relative">
            <Image
              src={getUserImagePath(user._id)}
              alt={`${user.firstName} ${user.lastName} Avatar`}
              width={96}
              height={96}
              className="w-24 h-24 rounded-full object-cover border-4 border-indigo-200 shadow-md hover:scale-105 transition-transform duration-300"
              onError={handleImageError}
            />
          </div>

          <div>
            <h1 className="text-4xl font-extrabold text-gray-900">
              {user.firstName} {user.lastName}
            </h1>
            <p className="mt-2 text-lg text-gray-600 flex items-center">
              <Briefcase className="w-5 h-5 mr-2 text-indigo-500" />
              <span className="font-semibold">
                {user.jd || "Desination Not Defined"}
              </span>
            </p>
          </div>
        </div>

        <span
          className={`cursor-default select-none px-4 py-1.5 rounded-full text-sm font-semibold tracking-wider shadow-md ${
            user.isActive
              ? "bg-green-50 text-green-700 border border-green-200"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {user.isActive ? "ACTIVE" : "INACTIVE"}
        </span>
      </div>

      {/* Middle Info - Grouped and Cleaned */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-6">
        {/* Role Card (Read-only) */}
        <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100">
          <div className="flex items-center mb-3 pb-2 border-b border-gray-100">
            <FileText className="w-5 h-5 mr-2 text-indigo-500" />
            <h2 className="text-lg font-bold text-gray-800">Role</h2>
          </div>
          <p className="text-gray-700 text-sm leading-relaxed">
            {user.role?.description || "No role provided."}
          </p>
        </div>

       {/* Password Card */}
<div className="bg-white rounded-xl shadow-md p-5 border border-gray-100">
  <div className="flex items-center mb-3 pb-2 border-b border-gray-100">
    <Lock className="w-5 h-5 mr-2 text-indigo-500" />
    <h2 className="text-lg font-bold text-gray-800">Password</h2>
  </div>
  <input
    type="password"
    value={user.password || ""}
    onChange={(e) => handleFieldChange("password", e.target.value)}
    onBlur={(e) =>
      handleFieldBlur("password", e.target.value, user.password)
    }
    placeholder="••••••••"
    // ✅ Logic: If permissions.edit is true, readOnly is false
    readOnly={!permissions.edit}
    className={`w-full p-3 rounded-xl border transition-all focus:outline-none ${
      permissions.edit
        ? "border-gray-200 bg-white text-gray-900 focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400"
        : "border-gray-100 bg-gray-50 text-gray-500 cursor-not-allowed"
    }`}
  />
  {!permissions.edit && (
    <p className="text-xs text-gray-400 mt-2">You do not have permission to change the password.</p>
  )}
</div>

        {/* Salary Card */}
        <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100">
          <div className="flex items-center mb-3 pb-2 border-b border-gray-100">
            <DollarSign className="w-5 h-5 mr-2 text-indigo-500" />
            <h2 className="text-lg font-bold text-gray-800">Salary</h2>
          </div>
          <input
            type="number"
            value={user.salary || ""}
            onChange={(e) => handleFieldChange("salary", e.target.value)}
            onBlur={(e) =>
              handleFieldBlur("salary", e.target.value, user.salary)
            }
            placeholder="Enter salary"
            min="0"
            step="0.01" // ✅ allows decimal values like 1000.50
            readOnly
            className="cursor-default select-none w-full p-3 rounded-xl border border-gray-200 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 transition-all"
          />
        </div>

        {/* Emergency Contact Card */}
        <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100">
          <div className="flex items-center mb-3 pb-2 border-b border-gray-100">
            <Tag className="w-5 h-5 mr-2 text-red-500" />
            <h2 className="text-lg font-bold text-gray-800">
              Emergency Contact
            </h2>
          </div>
          <div className="space-y-3">
            <input
              type="number"
              value={user.emergencyContact || ""}
              onChange={(e) =>
                handleFieldChange("emergencyContact", e.target.value)
              }
              onBlur={(e) =>
                handleFieldBlur(
                  "emergencyContact",
                  e.target.value,
                  user.emergencyContact,
                )
              }
              placeholder="Contact No."
              readOnly
              className="cursor-default select-none w-full p-3 rounded-xl border border-gray-200 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-400 focus:border-red-400 transition-all"
            />
            <input
              type="text"
              value={user.emergencyRelation || ""}
              onChange={(e) =>
                handleFieldChange("emergencyRelation", e.target.value)
              }
              onBlur={(e) =>
                handleFieldBlur(
                  "emergencyRelation",
                  e.target.value,
                  user.emergencyRelation,
                )
              }
              placeholder="Relationship"
              readOnly
              className="cursor-default select-none w-full p-3 rounded-xl border border-gray-200 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-400 focus:border-red-400 transition-all"
            />
          </div>
        </div>
      </div>

      {/* Primary Info & Files */}
      <div className="cursor-default select-none grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* LEFT SIDE: Primary Information */}
        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center mb-6">
            <UserCheck className="w-7 h-7 mr-3 text-indigo-500" />
            <h2 className="text-2xl font-semibold text-gray-800">
              Primary Information
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Primary Email */}
            <div className="flex flex-col">
              <label className="text-gray-500 font-medium mb-2">
                Primary Email
              </label>
              <div className="flex items-center bg-gray-50 rounded-xl border border-gray-200 focus-within:border-indigo-400 focus-within:ring-1 focus-within:ring-indigo-400 transition-all">
                <Mail className="w-5 h-5 ml-3 text-indigo-500" />
                <input
                  type="email"
                  value={user.primaryEmail || ""}
                  readOnly
                  placeholder="Primary Email"
                  className="cursor-default select-none w-full p-3 bg-transparent text-gray-900 placeholder-gray-400 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            {/* Secondary Email */}
            <div className="flex flex-col">
              <label className="text-gray-500 font-medium mb-2">
                Secondary Email
              </label>
              <div className="flex items-center bg-gray-50 rounded-xl border border-gray-200 focus-within:border-indigo-400 focus-within:ring-1 focus-within:ring-indigo-400 transition-all">
                <Mail className="w-5 h-5 ml-3 text-indigo-500" />
                <input
                  type="email"
                  value={user.secondaryEmail || ""}
                  onChange={(e) =>
                    handleFieldChange("secondaryEmail", e.target.value)
                  }
                  onBlur={(e) =>
                    handleFieldBlur(
                      "secondaryEmail",
                      e.target.value,
                      user.secondaryEmail,
                    )
                  }
                  placeholder="Secondary Email"
                  readOnly
                  className="cursor-default select-none w-full p-3 bg-transparent text-gray-900 placeholder-gray-400 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            {/* Phone Number */}
            <div className="flex flex-col">
              <label className="text-gray-500 font-medium mb-2">
                Phone Number
              </label>
              <div className="flex items-center bg-gray-50 rounded-xl border border-gray-200 focus-within:border-indigo-400 focus-within:ring-1 focus-within:ring-indigo-400 transition-all">
                <Phone className="w-5 h-5 ml-3 text-indigo-500" />
                <input
                  type="number"
                  value={user.phone || ""}
                  onChange={(e) => handleFieldChange("phone", e.target.value)}
                  onBlur={(e) =>
                    handleFieldBlur("phone", e.target.value, user.phone)
                  }
                  placeholder="Phone Number"
                  readOnly
                  className="cursor-default select-none w-full p-3 bg-transparent text-gray-900 placeholder-gray-400 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            {/* CNIC / ID */}
            <div className="flex flex-col">
              <label className="text-gray-500 font-medium mb-2">
                CNIC / ID
              </label>
              <div className="flex items-center bg-gray-50 rounded-xl border border-gray-200 focus-within:border-indigo-400 focus-within:ring-1 focus-within:ring-indigo-400 transition-all">
                <Shield className="w-5 h-5 ml-3 text-indigo-500" />
                <input
                  type="text"
                  value={user.cnic || ""}
                  onChange={(e) => handleFieldChange("cnic", e.target.value)}
                  onBlur={(e) =>
                    handleFieldBlur("cnic", e.target.value, user.cnic)
                  }
                  placeholder="CNIC / ID"
                  readOnly
                  className="cursor-default select-none w-full p-3 bg-transparent text-gray-900 placeholder-gray-400 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            {/* Experience */}
            <div className="flex flex-col">
              <label className="text-gray-500 font-medium mb-2">
                Experience (Years)
              </label>
              <div className="flex items-center bg-gray-50 rounded-xl border border-gray-200 focus-within:border-indigo-400 focus-within:ring-1 focus-within:ring-indigo-400 transition-all">
                <Clock className="w-5 h-5 ml-3 text-indigo-500" />
                <input
                  type="text"
                  value={user.exp || ""}
                  placeholder="Experience"
                  readOnly
                  className="cursor-default select-none w-full p-3 bg-transparent text-gray-900 placeholder-gray-400 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            {/* Father's Name */}
            <div className="flex flex-col">
              <label className="text-gray-500 font-medium mb-2">
                Father&apos;s Name
              </label>
              <div className="flex items-center bg-gray-50 rounded-xl border border-gray-200 focus-within:border-indigo-400 focus-within:ring-1 focus-within:ring-indigo-400 transition-all">
                <User className="w-5 h-5 ml-3 text-indigo-500" />
                <input
                  type="text"
                  value={user.fatherName || ""}
                  onChange={(e) =>
                    handleFieldChange("fatherName", e.target.value)
                  }
                  onBlur={(e) =>
                    handleFieldBlur(
                      "fatherName",
                      e.target.value,
                      user.fatherName,
                    )
                  }
                  placeholder="Father's Name"
                  readOnly
                  className="cursor-default select-none w-full p-3 bg-transparent text-gray-900 placeholder-gray-400 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            {/* Joining Date */}
            <div className="flex flex-col">
              <label className="text-gray-500 font-medium mb-2">
                Joining Date
              </label>
              <div className="flex items-center bg-gray-50 rounded-xl border border-gray-200 focus-within:border-indigo-400 focus-within:ring-1 focus-within:ring-indigo-400 transition-all">
                <Calendar className="w-5 h-5 ml-3 text-indigo-500" />
                <input
                  type="date"
                  value={
                    user.joiningDate
                      ? new Date(user.joiningDate).toISOString().split("T")[0]
                      : ""
                  }
                  readOnly
                  className="cursor-default select-none w-full p-3 bg-transparent text-gray-900 placeholder-gray-400 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            {/* Tenure */}
            <div className="flex flex-col">
              <label className="text-gray-500 font-medium mb-2">Tenure</label>
              <div className="flex items-center bg-gray-50 rounded-xl border border-gray-200 focus-within:border-indigo-400 focus-within:ring-1 focus-within:ring-indigo-400 transition-all">
                <Calendar className="w-5 h-5 ml-3 text-indigo-500" />
                <input
                  type="text"
                  value={calculateTenure(user.joiningDate)}
                  placeholder="Tenure"
                  readOnly
                  className="cursor-default select-none w-full p-3 bg-transparent text-gray-900 placeholder-gray-400 rounded-xl focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE: Bank Details + Attached Files */}
        <div className="space-y-6">
          {/* BANK DETAILS CARD */}
          <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100">
            <div className="flex items-center mb-4 pb-2 border-b border-gray-100">
              <Banknote className="w-6 h-6 mr-2 text-indigo-500" />
              <h2 className="text-xl font-bold text-gray-800">Bank Details</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Account Title */}
              <div className="flex flex-col">
                <label className="text-gray-500 font-medium mb-1">
                  Acc Holder Name
                </label>
                <input
                  type="text"
                  value={user.accHolderName || ""}
                  readOnly
                  placeholder="Account Holder Name"
                  className="cursor-default select-none w-full p-3 bg-gray-50 rounded-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                />
              </div>

              {/* Account Number */}
              <div className="flex flex-col">
                <label className="text-gray-500 font-medium mb-1">
                  Account Number
                </label>
                <input
                  type="text"
                  value={user.accNumber || ""}
                  readOnly
                  placeholder="Account Number"
                  className="cursor-default select-none w-full p-3 bg-gray-50 rounded-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                />
              </div>

              {/* Bank Name */}
              <div className="flex flex-col">
                <label className="text-gray-500 font-medium mb-1">
                  Bank Name
                </label>
                <input
                  type="text"
                  value={user.bankName || ""}
                  readOnly
                  placeholder="Enter Bank Name"
                  className="cursor-default select-none w-full p-3 bg-gray-50 rounded-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                />
              </div>

              {/* IBAN */}
              <div className="flex flex-col">
                <label className="text-gray-500 font-medium mb-1">IBAN</label>
                <input
                  type="text"
                  value={user.iban || ""}
                  readOnly
                  placeholder="IBAN Number"
                  className="cursor-default select-none w-full p-3 bg-gray-50 rounded-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                />
              </div>
            </div>
          </div>

          {/* ATTACHED FILES CARD */}
          <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100">
            <div className="flex items-center mb-4 pb-2 border-b border-gray-100">
              <Paperclip className="w-6 h-6 mr-2 text-indigo-500" />
              <h2 className="text-xl font-bold text-gray-800">
                Attached Files
              </h2>
            </div>

            {/* Scrollable list with modern scrollbar */}
            <div className="max-h-35 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-indigo-300 scrollbar-track-gray-100">
              {files.length > 0 ? (
                <ul className="space-y-3">
                  {files.map((file) => (
                    <li
                      key={file._id}
                      className="p-3 rounded-lg bg-indigo-50 hover:bg-indigo-100 flex flex-col transition border border-indigo-200"
                    >
                      <span className="text-sm font-semibold text-gray-800">
                        {file.title}
                      </span>
                      <p className="text-xs text-gray-500 truncate">
                        {file.description}
                      </p>
                      <a
                        href={file.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 text-xs text-indigo-600 font-medium hover:underline"
                      >
                        View / Download
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex items-center justify-center h-32 bg-gray-50 rounded-lg text-gray-500 text-sm">
                  No files attached.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ✅ SHIFTS SECTION - ACCESSED VIA LOCALSTORAGE "userRole" */}
      <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 border border-gray-100 border-l-8 border-l-indigo-500">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="flex items-center">
            <div className="p-3 bg-indigo-50 rounded-xl mr-4">
              <Timer className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                🏆 Working Hours
              </h2>
              <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">
                Standard Schedule
              </p>
            </div>
          </div>

          <div className="flex-grow grid grid-cols-1 md:grid-cols-3 gap-6 w-full lg:w-auto">
            {/* Clock In */}
            <div className="relative">
              <label className="block text-xs font-bold text-indigo-500 mb-1 ml-1 uppercase">
                Clock In Time
              </label>
              <div
                className={`flex items-center rounded-xl border p-1 transition-all ${!isSuperAdmin ? "bg-gray-100 border-gray-200" : "bg-gray-50 border-gray-200 focus-within:ring-2 focus-within:ring-indigo-400"}`}
              >
                <Clock className="w-4 h-4 ml-2 text-gray-400" />
                <input
                  type="time"
                  value={user.shiftIn || "10:00"}
                  readOnly={!isSuperAdmin}
                  onChange={(e) => handleFieldChange("shiftIn", e.target.value)}
                  onBlur={(e) => handleFieldBlur("shiftIn", e.target.value)}
                  className={`cursor-default select-none w-full p-2 bg-transparent text-gray-700 font-semibold focus:outline-none ${!isSuperAdmin ? "cursor-not-allowed" : "cursor-pointer"}`}
                />
              </div>
            </div>

            {/* Clock Out */}
            <div className="relative">
              <label className="block text-xs font-bold text-indigo-500 mb-1 ml-1 uppercase">
                Clock Out Time
              </label>
              <div
                className={`flex items-center rounded-xl border p-1 transition-all ${!isSuperAdmin ? "bg-gray-100 border-gray-200" : "bg-gray-50 border-gray-200 focus-within:ring-2 focus-within:ring-indigo-400"}`}
              >
                <Clock className="w-4 h-4 ml-2 text-gray-400" />
                <input
                  type="time"
                  value={user.shiftOut || "19:00"}
                  readOnly={!isSuperAdmin}
                  onChange={(e) =>
                    handleFieldChange("shiftOut", e.target.value)
                  }
                  onBlur={(e) => handleFieldBlur("shiftOut", e.target.value)}
                  className={`cursor-default select-none w-full p-2 bg-transparent text-gray-700 font-semibold focus:outline-none ${!isSuperAdmin ? "cursor-not-allowed" : "cursor-pointer"}`}
                />
              </div>
            </div>

            {/* Late Mark */}
            <div className="relative">
              <label className="block text-xs font-bold text-red-500 mb-1 ml-1 uppercase">
                Late Mark After
              </label>
              <div
                className={`flex items-center rounded-xl border p-1 transition-all ${!isSuperAdmin ? "bg-gray-100 border-gray-200" : "bg-gray-50 border-gray-200 focus-within:ring-2 focus-within:ring-red-400"}`}
              >
                <Timer className="w-4 h-4 ml-2 text-gray-400" />
                <input
                  type="number"
                  value={user.lateMark || 30}
                  readOnly={!isSuperAdmin}
                  onChange={(e) =>
                    handleFieldChange("lateMark", e.target.value)
                  }
                  onBlur={(e) => handleFieldBlur("lateMark", e.target.value)}
                  className={`cursor-default select-none w-full p-2 bg-transparent text-gray-700 font-semibold focus:outline-none ${!isSuperAdmin ? "cursor-not-allowed" : "cursor-pointer"}`}
                />
                <span className="pr-3 text-xs font-bold text-gray-400">
                  MINS
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ratings Section - Enhanced Design */}
      <div className="cursor-default select-none grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Monthly AVG Rating Chart */}
        <div className="bg-white rounded-xl shadow-lg p-6 relative flex flex-col border border-gray-100">
          <div className="flex items-center justify-between gap-4 mb-4 z-10 relative pb-3 border-b border-gray-100">
            {" "}
            {/* Subtle border */}
            <div className="flex items-center">
              <h2 className="text-xl font-bold text-gray-800">
                Monthly AVG Rating
              </h2>
            </div>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="cursor-pointer border border-gray-200 rounded-lg px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm bg-gray-50 cursor-pointer hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 z-50"
            >
              {/* This is now a valid array, so .map() works */}
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div className="w-full h-[400px] relative z-0">
            <MonthlyRatingPieChart
              monthlyRatings={monthlyRatings}
              selectedYear={selectedYear}
            />
          </div>
        </div>

        {/* Year AVG Rating Card (Using the new component) */}
        <YearAvgRatingCard
          avgRating={selectedMonthsAvgRating}
          selectedYear={selectedYear}
          selectedMonths={selectedMonths}
          onMonthSelect={handleMonthSelect}
        />

        {canApplyIncrement && (
          <YearlyIncrementCard
            incrementState={incrementState}
            selectedYear={selectedYear}
          />
        )}
      </div>
    </div>
  );
}
