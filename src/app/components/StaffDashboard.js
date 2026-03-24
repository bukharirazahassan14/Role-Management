import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getServerTime } from "@/app/components/attendance/serverTime";

// --- Lucide Icons ---
import {
  User,
  Mail,
  Calendar,
  CheckCircle,
  ArrowRight,
  TrendingUp,
  Flame,
  BellRing,
  Briefcase,
  Bell,
  MapPin,
  Square,
  Play,
} from "lucide-react";

import {
  Waves,
  Palmtree,
  Stethoscope,
  PartyPopper,
  Umbrella,
  Sun,
  Heart,
  Compass,
  Coffee,
} from "lucide-react";

export const PALETTES = [
  { color: "text-cyan-600", bg: "bg-cyan-50", accent: "#22d3ee", icon: Waves },
  { color: "text-emerald-600", bg: "bg-emerald-50", accent: "#10b981", icon: Palmtree },
  { color: "text-amber-600", bg: "bg-amber-50", accent: "#fbbf24", icon: Briefcase },
  { color: "text-rose-600", bg: "bg-rose-50", accent: "#f43f5e", icon: Stethoscope },
  { color: "text-indigo-600", bg: "bg-indigo-50", accent: "#818cf8", icon: PartyPopper },
  { color: "text-purple-600", bg: "bg-purple-50", accent: "#c084fc", icon: Umbrella },
  { color: "text-orange-600", bg: "bg-orange-50", accent: "#fb923c", icon: Sun },
  { color: "text-pink-600", bg: "bg-pink-50", accent: "#f472b6", icon: Heart },
  { color: "text-blue-600", bg: "bg-blue-50", accent: "#60a5fa", icon: Compass },
  { color: "text-teal-600", bg: "bg-teal-50", accent: "#2dd4bf", icon: Coffee },
];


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



// Get current date details
const now = new Date();
const currentMonth = now.getMonth();
const currentYear = now.getFullYear();
const today = now.getDate();

// Get total days in March (31)
const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

const currentMonthDays = Array.from({ length: daysInMonth }, (_, i) => {
  const day = i + 1;
  const dateObj = new Date(currentYear, currentMonth, day);
  const dayOfWeek = dateObj.getDay(); // 0 = Sunday, 6 = Saturday

  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  
  let status = 'present';

  if (day > today) {
    status = 'future';
  } else if (isWeekend) {
    status = 'holiday';
  } else if (day === 10) { 
    status = 'absent'; // Explicitly set March 10th as Absent
  } else if (day === 5 || day === 15) {
    status = 'late';
  } else if (day === 7) {
    status = 'absent';
  } else if (day === 12) {
    status = 'leave';
  }
  
  return { day, status };
});

const statusColors = {
  present: "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]",
  late: "bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.3)]",
  absent: "bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.3)]",
  leave: "bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.3)]",
  holiday: "bg-gray-400 shadow-sm", // Weekend
  future: "bg-gray-100",
};

// --- UPDATED ATTENDANCE CARD WITH 9H + OVERTIME LOGIC ---
const AttendanceCard = () => {
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [serverTime, setServerTime] = useState(null);
  const [punchInTime, setPunchInTime] = useState(null);
  const [punchOutTime, setPunchOutTime] = useState(null);
  const [progress, setProgress] = useState(0);
  const [workTimer, setWorkTimer] = useState({ h: "00", m: "00", s: "00" });
  const [isLoading, setIsLoading] = useState(false);
  // NEW STATE: Tracks if the shift is completely finished for today
  const [isShiftFullCompleted, setIsShiftFullCompleted] = useState(false);

  // --- Inside AttendanceCard component ---

  // 1. Initial Sync: Server Time & Restore Session from DB
  useEffect(() => {
    const initAttendance = async () => {
      const storedId = localStorage.getItem("loginID");

      const data = await getServerTime();
      const offset = data.timestamp - Date.now();

      const timer = setInterval(() => {
        setServerTime(new Date(Date.now() + offset));
      }, 1000);

      if (storedId) {
        try {
          const res = await fetch("/api/attendance/checkIn", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: storedId, fetchHistory: true }),
          });
          const history = await res.json();

          const today = new Date(data.timestamp);
          today.setHours(0, 0, 0, 0);

          const activeRecord = history.find(
            (r) => new Date(r.date).getTime() === today.getTime(),
          );

          if (activeRecord) {
            const lowerStatus = activeRecord.status?.toLowerCase() || "";
            const isLeaveOrAbsent =
              lowerStatus === "onleave" || lowerStatus === "absent";

            // If record has check-in, set it
            if (activeRecord.checkIn) {
              setPunchInTime(new Date(activeRecord.checkIn));
            }

            // If record has check-out, set it
            if (activeRecord.checkOut) {
              setPunchOutTime(new Date(activeRecord.checkOut));
            }

            // Logic to block the button:
            // Block if: 1. Status is Leave/Absent OR 2. Already checked out
            if (isLeaveOrAbsent || activeRecord.checkOut) {
              setIsShiftFullCompleted(true);
              setIsCheckedIn(false);

              // If it was a leave/absent, ensure timer shows 0
              if (isLeaveOrAbsent && !activeRecord.checkIn) {
                setWorkTimer({ h: "00", m: "00", s: "00" });
              }
            } else if (activeRecord.checkIn && !activeRecord.checkOut) {
              // Only set checked in if there is a check-in AND no check-out
              setIsCheckedIn(true);
            }
          }
        } catch (err) {
          console.error("Failed to restore session:", err);
        }
      }

      return () => clearInterval(timer);
    };
    initAttendance();
  }, []);

  // 2. Live Stopwatch & Progress (No changes needed here)
  useEffect(() => {
    if (isCheckedIn && punchInTime && serverTime) {
      const diffInMs = serverTime.getTime() - punchInTime.getTime();
      const hours = Math.floor(diffInMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffInMs % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diffInMs % (1000 * 60)) / 1000);

      setWorkTimer({
        h: String(hours).padStart(2, "0"),
        m: String(minutes).padStart(2, "0"),
        s: String(seconds).padStart(2, "0"),
      });

      const nineHoursInMs = 9 * 60 * 60 * 1000;
      setProgress((diffInMs / nineHoursInMs) * 100);
    }
  }, [isCheckedIn, punchInTime, serverTime]);

  // 3. API Handlers
  const handleToggleCheck = async () => {
    const storedId = localStorage.getItem("loginID");
    // UPDATE: Prevent action if shift is already completed
    if (!storedId || isLoading || isShiftFullCompleted) return;

    setIsLoading(true);
    const action = isCheckedIn ? "checkout" : "checkin";

    try {
      const { timestamp } = await getServerTime();

      const response = await fetch("/api/attendance/checkIn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: storedId,
          timestamp: timestamp,
          action: action,
        }),
      });

      if (response.ok) {
        if (action === "checkin") {
          setPunchInTime(new Date(timestamp));
          setPunchOutTime(null);
          setIsCheckedIn(true);
          setProgress(0);
        } else {
          setPunchOutTime(new Date(timestamp));
          setIsCheckedIn(false);
          // UPDATE: Lock the button immediately after successful checkout
          setIsShiftFullCompleted(true);
        }
      }
    } catch (e) {
      console.error("Attendance API Error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const formatPKTime = (date) => {
    if (!date) return "--:-- --";
    return date
      .toLocaleTimeString("en-PK", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
      .toUpperCase();
  };

  if (!serverTime)
    return (
      <div className="h-80 bg-white rounded-3xl flex items-center justify-center text-slate-500 animate-pulse font-bold uppercase text-xs">
        Connecting...
      </div>
    );

  const isOvertime = progress > 100;

  return (
    <div className="cursor-default select-none bg-white p-6 h-80 rounded-3xl shadow-2xl border border-gray-100 flex flex-col justify-between transition-all duration-300">
      <div className="flex justify-between items-start">
        <div className="space-y-1">
          <span
            className={`text-[10px] font-black px-2 py-0.5 rounded-md tracking-tight uppercase ${
              isShiftFullCompleted
                ? "bg-blue-100 text-blue-700" // Leave/Locked color
                : isCheckedIn
                  ? "bg-teal-100 text-teal-700"
                  : "bg-slate-100 text-slate-600"
            }`}
          >
            {isLoading
              ? "Processing..."
              : isShiftFullCompleted
                ? "Record Locked / Completed" // Clarified label
                : isCheckedIn
                  ? isOvertime
                    ? "Overtime Active"
                    : "On Clock"
                  : "Standby Mode"}
          </span>
          <p className="text-[11px] font-bold text-slate-500 tracking-wide uppercase pl-0.5">
            {serverTime
              .toLocaleDateString("en-PK", {
                weekday: "short",
                day: "2-digit",
                month: "short",
              })
              .toUpperCase()}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
            Server PKT
          </p>
          <p className="text-sm font-bold text-slate-700 tracking-tight">
            {formatPKTime(serverTime)}
          </p>
        </div>
      </div>

      <div className="text-center py-2">
        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">
          Duration Worked
        </h3>

        <div className="flex items-center justify-center gap-2">
          <div className="flex flex-col items-center min-w-[60px]">
            <span className="text-5xl font-bold text-slate-800 tracking-tighter">
              {workTimer.h}
            </span>
            <span className="text-[10px] font-black text-slate-500 uppercase">
              hrs
            </span>
          </div>
          <span className="text-3xl font-bold text-slate-300 mb-6">:</span>
          <div className="flex flex-col items-center min-w-[60px]">
            <span className="text-5xl font-bold text-slate-800 tracking-tighter">
              {workTimer.m}
            </span>
            <span className="text-[10px] font-black text-slate-500 uppercase">
              min
            </span>
          </div>
          <span className="text-3xl font-bold text-slate-300 mb-6">:</span>
          <div className="flex flex-col items-center min-w-[60px]">
            <span
              className={`text-5xl font-bold tracking-tighter ${isCheckedIn ? "text-teal-500" : "text-slate-800"}`}
            >
              {workTimer.s}
            </span>
            <span className="text-[10px] font-black text-slate-500 uppercase">
              sec
            </span>
          </div>
        </div>

        <div className="mt-5 flex justify-center gap-8">
          {punchInTime && (
            <div className="flex flex-col items-center">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                Check In
              </span>
              <span className="text-[11px] font-extrabold text-teal-600">
                {formatPKTime(punchInTime)}
              </span>
            </div>
          )}
          {punchOutTime && !isCheckedIn && (
            <div className="flex flex-col items-center border-l-2 border-slate-100 pl-8">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                Check Out
              </span>
              <span className="text-[11px] font-extrabold text-rose-500">
                {formatPKTime(punchOutTime)}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex justify-between items-end px-1">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
              9h Daily Goal
            </span>
            <span className="text-[11px] font-black text-slate-700">
              {progress.toFixed(1)}%
            </span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden shadow-inner">
            <div
              className={`h-full transition-all duration-700 ease-out ${isOvertime ? "bg-orange-500" : "bg-[#26C6B2]"}`}
              style={{ width: `${Math.min(progress, 100)}%` }}
            ></div>
          </div>
        </div>

        {/* UPDATED BUTTON: Includes isShiftFullCompleted logic */}
        <button
          disabled={isLoading || isShiftFullCompleted}
          onClick={handleToggleCheck}
          className={`cursor-pointer w-full py-3.5 rounded-2xl font-black text-[12px] uppercase tracking-[0.15em] flex items-center justify-center gap-2 transition-all duration-300 shadow-xl ${
            isLoading || isShiftFullCompleted
              ? "bg-gray-200 text-gray-400 cursor-not-allowed shadow-none"
              : isCheckedIn
                ? "bg-rose-500 text-white shadow-rose-200"
                : "bg-[#26C6B2] text-white shadow-teal-200"
          } hover:brightness-110 active:scale-[0.97]`}
        >
          {isLoading ? (
            "Syncing..."
          ) : isShiftFullCompleted ? (
            "Work Completed"
          ) : isCheckedIn ? (
            <>
              <Square className="h-3.5 w-3.5 fill-current" /> Check Out
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" /> Check IN
            </>
          )}
        </button>
      </div>
    </div>
  );
};
// --- Circular Progress Bar Component (Reused for StatCards) ---
const CircularProgressBar = ({ percentage, color }) => {
  const safePercentage = Math.max(
    0,
    Math.min(100, isNaN(percentage) ? 0 : percentage),
  );
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safePercentage / 100) * circumference;

  return (
    <div className="cursor-default select-none relative w-20 h-20">
      <svg className="w-full h-full transform -rotate-90">
        {/* Background circle */}
        <circle
          strokeWidth="8"
          stroke="#e5e7eb" // Tailwind gray-200
          fill="transparent"
          r={radius}
          cx="50%"
          cy="50%"
        />
        {/* Progress circle */}
        <circle
          strokeWidth="8"
          stroke={color} // ✅ use passed-in raw color
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          fill="transparent"
          r={radius}
          cx="50%"
          cy="50%"
          style={{ transition: "stroke-dashoffset 0.8s ease-out" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-base font-semibold text-gray-800">
          {Math.round(safePercentage)}%
        </span>
      </div>
    </div>
  );
};

// --- Quick Stat Card Component ---
const StatCard = ({
  title,
  value,
  unit,
  icon: Icon,
  iconBg,
  iconColor, // Added for icon visibility
  progressPercentage,
  progressColor,
}) => (
  <div className="cursor-default select-none bg-white p-5 rounded-2xl shadow-md border border-gray-100 flex flex-col md:flex-row items-center justify-between gap-4 transition-all duration-300 hover:shadow-lg hover:scale-[1.02]">
    <div className="flex items-center gap-4">
      {/* Updated to use iconColor and rounded-xl */}
      <div className={`p-3 rounded-xl ${iconBg} ${iconColor || 'text-white'} shadow-sm flex items-center justify-center`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <p className="text-2xl font-bold text-gray-900">
          {value}
          <span className="text-base font-semibold text-indigo-600 ml-1">
            {unit}
          </span>
        </p>
      </div>
    </div>
    {progressPercentage !== undefined && (
      <CircularProgressBar
        percentage={progressPercentage}
        color={progressColor}
      />
    )}
  </div>
);

// --- 4. DASHBOARD SECTION CARDS ---

// --- User Profile Card Component ---
const ProfileCard = ({ user }) => {
  const router = useRouter();
  const [loginID, setLoginID] = useState(null);

  useEffect(() => {
    const storedID = localStorage.getItem("loginID");
    if (storedID) {
      setLoginID(storedID);
    }
  }, []);

  const handleArrowClick = () => {
    if (loginID) {
      router.push(`/main/UserProfile?userID=${loginID}`);
    } else {
      console.warn("No loginID found in localStorage");
    }
  };

  return (
    <div className="cursor-default select-none bg-white p-4 h-80 rounded-3xl shadow-2xl border border-gray-100 flex flex-col items-center text-center transition-all duration-300 hover:scale-[1.02] hover:shadow-3xl">
      {/* 1. Header: Avatar and Animated Arrow */}
      <div className="flex items-center justify-between w-full mb-6">
        {/* Avatar */}
        <div className="relative">
          {loginID ? (
            <Image
              src={getUserImagePath(loginID)}
              alt="Profile Image"
              width={90}
              height={90}
              className="rounded-full border-4 border-indigo-200 shadow-inner"
              onError={handleImageError}
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-indigo-100 flex items-center justify-center">
              <User className="h-10 w-10 text-indigo-600" />
            </div>
          )}
        </div>

        {/* Animated Arrow */}
        <ArrowRight
          className="h-8 w-8 text-indigo-500 cursor-pointer animate-bounce"
          aria-label="View Score Details"
          onClick={handleArrowClick}
        />
      </div>

      {/* 2. Primary Details (Name and Role) */}
      <div className="w-full text-left mb-6">
        {/* Name */}
        <h2 className="text-3xl font-extrabold text-gray-900 leading-tight mb-2">
          {user.name}
        </h2>

        {/* Role with Caption + Icon */}
        <div className="flex items-center gap-2">
          <div className="p-2 bg-purple-100 rounded-full shadow-sm">
            <Briefcase className="h-5 w-5 text-purple-600" />
          </div>
          <p className="text-lg font-semibold bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-pink-500">
            {user.jd}
          </p>
        </div>
      </div>

      {/* 3. Contact Info */}
      <div className="w-full pt-4 border-t border-gray-200">
        <div className="flex items-center justify-start text-gray-600 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors duration-200">
          <Mail className="h-5 w-5 mr-3 text-indigo-500 flex-shrink-0" />
          <span className="text-base font-medium truncate">{user.email}</span>
        </div>
      </div>
    </div>
  );
};

// --- Modern Score Summary Card (Circular Ring) ---
const ScoreSummaryCard = ({ currentScore, maxScore, performance }) => {
  const router = useRouter();
  const loginID = localStorage.getItem("loginID");
  const percentage = (currentScore / maxScore) * 100;

  // --- Dynamic Styling Logic ---
  let sentimentColorClass;
  let sentimentIcon;

  if (currentScore < 1) {
    sentimentColorClass = "text-red-600 bg-red-50";
    sentimentIcon = <Flame className="h-5 w-5 text-red-600" />;
  } else if (currentScore < 2) {
    sentimentColorClass = "text-orange-500 bg-orange-50";
    sentimentIcon = <TrendingUp className="h-5 w-5 text-orange-500" />;
  } else if (currentScore < 3) {
    sentimentColorClass = "text-yellow-500 bg-yellow-50";
    sentimentIcon = <TrendingUp className="h-5 w-5 text-yellow-500" />;
  } else if (currentScore < 4) {
    sentimentColorClass = "text-green-600 bg-green-50";
    sentimentIcon = <CheckCircle className="h-5 w-5 text-green-600" />;
  } else {
    sentimentColorClass = "text-blue-600 bg-blue-50";
    sentimentIcon = <CheckCircle className="h-5 w-5 text-blue-600" />;
  }

  // --- Match ring color to your provided palette ---
  const getColorByScore = (score) => {
    if (score < 1) return "#dc2626"; // red
    if (score < 2) return "#f97316"; // orange
    if (score < 3) return "#eab308"; // yellow
    if (score < 4) return "#16a34a"; // green
    return "#2563eb"; // blue
  };

  const ringColor = getColorByScore(currentScore);

  // --- Circular Progress Ring Sub-Component ---
  const ProgressRing = ({ radius, stroke, progress }) => {
    const normalizedRadius = radius - stroke * 2;
    const circumference = normalizedRadius * 2 * Math.PI;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    return (
      <svg height={radius * 2} width={radius * 2} className="rotate-[-90deg]">
        <circle
          stroke="#f3f4f6"
          fill="transparent"
          strokeWidth={stroke}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
        <circle
          className="transition-all duration-1000 ease-in-out"
          strokeLinecap="round"
          strokeWidth={stroke}
          strokeDasharray={`${circumference} ${circumference}`}
          style={{ strokeDashoffset, stroke: ringColor }}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
      </svg>
    );
  };

  // --- Click Handler for Navigation ---
  const handleViewEvaluation = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const queryParams = new URLSearchParams({
      userId: loginID,
      year,
      month,
      weekNumber: 1,
    }).toString();

    router.push(`/main/WeeklyEvaluationViewEdit?${queryParams}`);
  };

  // --- Circle Config ---
  const R = 60;
  const STROKE = 10;

  return (
    <div className="cursor-default select-none bg-white p-10 h-80 rounded-3xl shadow-2xl border border-gray-100 flex flex-col items-center text-center transition-all duration-300 hover:scale-[1.03] hover:shadow-3xl">
      {/* Header */}
      <div className="flex items-start justify-between w-full mb-4">
        <div className="flex items-center space-x-2">
          <div
            className={`p-1 rounded-lg ${sentimentColorClass} flex items-center justify-center`}
          >
            {sentimentIcon}
          </div>
          <h2 className="text-lg font-bold text-gray-800">
            Current Month Average
          </h2>
        </div>

        <ArrowRight
          onClick={handleViewEvaluation}
          className="h-8 w-8 text-indigo-500 cursor-pointer animate-bounce"
          aria-label="View Score Details"
        />
      </div>

      {/* Progress Ring */}
      <div className="relative h-[120px] w-[120px] mb-6 bg-gray-900 rounded-full shadow-inner">
        <ProgressRing radius={R} stroke={STROKE} progress={percentage} />
        <span className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-white leading-none">
            {currentScore.toFixed(2)}
          </span>
          {/* ✅ Performance label */}
          <span
            className="text-xs font-semibold mt-1"
            style={{ color: ringColor }}
          ></span>
        </span>
      </div>

      {/* Scores */}
      <div className="flex flex-col items-center w-full">
        <p className="text-3xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 leading-none">
          {performance}
        </p>
      </div>
    </div>
  );
};

// --- Month Performance Chart (Sleeker Pill-Bar Style) ---
const MonthPerformanceChart = ({ monthlyAverages }) => {
  const getMonthLabel = (month, year) => {
    const date = new Date();
    date.setMonth(month - 1);
    const shortMonth = date.toLocaleString("default", { month: "short" });
    const shortYear = year.toString().slice(-2);
    return `${shortMonth} '${shortYear}`; // e.g., Oct '25
  };

  // --- Color logic reused ---
  const getColorByScore = (score) => {
    if (score < 1) return "#dc2626"; // red-600
    if (score < 2) return "#f97316"; // orange-500
    if (score < 3) return "#eab308"; // yellow-500
    if (score < 4) return "#16a34a"; // green-600
    return "#2563eb"; // blue-600
  };

  return (
    <div className="cursor-default select-none bg-white p-8 rounded-3xl shadow-2xl border border-gray-100 transition-all duration-300 hover:shadow-3xl hover:scale-[1.01] backdrop-blur-sm relative overflow-hidden">
      <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center justify-between">
        <span>Last 6 Months Average Performance</span>
        <span className="text-xs text-gray-400 font-medium tracking-wide">
          (Scale: 0 - 5)
        </span>
      </h2>

      {!monthlyAverages || monthlyAverages.length === 0 ? (
        <p className="text-gray-500 text-sm">No performance data available.</p>
      ) : (
        <div className="space-y-5">
          {monthlyAverages.map((data, index) => {
            const baseMax = 5.0;
            const score = data.avgRating || 0;
            const barWidth = Math.min(100, (score / baseMax) * 100);
            const barColor = score === 0 ? "#d1d5db" : getColorByScore(score);

            return (
              <div
                key={index}
                className="flex items-center gap-4 group hover:scale-[1.01] transition-all duration-300"
              >
                {/* Month + Year Label */}
                <div className="w-1/5 text-base font-semibold text-gray-700 group-hover:text-gray-900 transition">
                  {getMonthLabel(data.month, data.year)}
                </div>

                {/* Performance Bar */}
                {/* 💡 CHANGE: Reduced bar height from h-3 to h-2 */}
                <div className="flex-grow bg-gray-200 rounded-full h-2 overflow-hidden border border-gray-300/40 relative">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out shadow-md shadow-black/10"
                    style={{
                      width: `${barWidth}%`,
                      backgroundColor: barColor,
                    }}
                  ></div>
                </div>

                {/* Numeric Score */}
                <div className="w-[12%] text-lg font-bold text-right text-gray-800">
                  {score.toFixed(2)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// --- KPI Color Helper Function (Based on Achieved/Target Ratio) ---
const getColorByScore = (achieved, target) => {
  if (target === 0) return "#d1d5db"; // grey
  const ratio = achieved / target; // normalized ratio 0-1
  if (ratio <= 0.2) return "#dc2626"; // red
  if (ratio <= 0.4) return "#f97316"; // orange
  if (ratio <= 0.6) return "#eab308"; // yellow
  if (ratio <= 0.8) return "#16a34a"; // green
  return "#2563eb"; // blue
};

// --- KPI Breakdown Card (Progress Bars) ---

const KpiBreakdownCard = ({ data, staffData }) => {
  if (!data || data.length === 0) {
    return (
      <div className="bg-white p-5 rounded-3xl shadow-2xl border border-gray-100 h-96 flex items-center justify-center text-gray-500">
        No KPI data available
      </div>
    );
  }

  return (
    <div className="cursor-default select-none bg-white p-5 rounded-3xl h-96 shadow-2xl border border-gray-100 transition-all duration-300 hover:shadow-3xl">
      <h2 className="text-xl font-extrabold text-gray-900 mb-4 pb-2 border-b border-gray-100">
        {/* Week {staffData?.currentWeekNumber ?? "N/A"} KPI Insights */}
        Key performance indicators (KPIs)
      </h2>

      <div className="space-y-5">
        {data.slice(0, 5).map((item, idx) => {
          const score = Number(item.achieved || 0);
          const target = Number(item.weightage || 0);
          const percentage = target ? (score / target) * 100 : 0;
          const barColor = getColorByScore(score, target);

          // Determine performance text
          let performance = "";
          const ratio = score / target;
          if (ratio <= 0.2) performance = "Poor";
          else if (ratio <= 0.4) performance = "Partial";
          else if (ratio <= 0.6) performance = "Normal";
          else if (ratio <= 0.8) performance = "Good";
          else performance = "Excellent";

          return (
            <div key={idx} className="space-y-1.5">
              {/* KPI Name + Target % + Achieved % + Performance inline */}
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-gray-700">
                    {item.kpiName || item.name}
                  </span>
                  <span className="text-sm font-semibold text-gray-400">
                    {target}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-gray-800">
                    {score}%
                  </span>
                  <span
                    className="text-sm font-semibold"
                    style={{ color: barColor }}
                  >
                    {/* {performance} */}
                  </span>
                </div>
              </div>

              {/* Slim Progress Bar */}
              <div className="w-full bg-gray-200 rounded-full h-2 relative overflow-hidden shadow-inner shadow-gray-300/50">
                <div
                  className="h-2 rounded-full transition-all duration-700 ease-out"
                  style={{
                    width: `${Math.min(100, percentage)}%`,
                    backgroundColor: barColor,
                  }}
                ></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// --- 5. MAIN STAFF DASHBOARD COMPONENT ---
export default function StaffDashboard() {
  const [staffData, setStaffData] = useState(null);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const scoreProgress = staffData ? (staffData.currentWeekRating / 5) * 100 : 0;

  let scoreColor = "#d1d5db"; // default gray-300

  if (staffData) {
    if (staffData.currentWeekRating < 2) {
      scoreColor = "#dc2626"; // Tailwind red-600
    } else if (staffData.currentWeekRating < 3) {
      scoreColor = "#f97316"; // Tailwind orange-500
    } else if (staffData.currentWeekRating < 4) {
      scoreColor = "#eab308"; // Tailwind yellow-500
    } else if (staffData.currentWeekRating < 4.5) {
      scoreColor = "#16a34a"; // Tailwind green-600
    } else {
      scoreColor = "#2563eb"; // Tailwind blue-600
    }
  }

  // --- Data Fetching Effect (API Call) ---
  useEffect(() => {
    const loginId = localStorage.getItem("loginID");
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    fetch(
      `/api/weeklyevaluation/staffdashboard?userId=${loginId}&year=${year}&month=${month}`,
    )
      .then((res) => res.json())
      .then((data) => {
        setStaffData(data);
      })
      .catch((err) => console.error("❌ API call failed:", err));
  }, []);

  useEffect(() => {
    const loginId = localStorage.getItem("loginID");
    const year = new Date().getFullYear();

    fetch(
      `/api/UserAccessControl/leavebalance?employeeId=${loginId}&year=${year}`,
    )
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setLeaveTypes(data.data); // bind API result
        }
      })
      .catch((err) => console.error("Leave Balance API Error:", err));
  }, []);

  // --- Loading State Render ---
  if (!staffData) {
    return <div className="text-center py-10">Loading...</div>;
  }

  // --- Main Dashboard Layout Render ---
return (
  <div className="bg-gray-100 min-h-screen py-6 font-['Inter']">
    <div className="w-full px-4 sm:px-6 lg:px-8 max-w-[1500px] mx-auto">
      <div className="flex flex-col gap-6">

        {/* ROW 1: PRIMARY ACTION CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          <ProfileCard
            user={{
              name: staffData.fullName,
              email: staffData.primaryEmail,
              role: staffData.roleDesc,
              jd: staffData.jd,
            }}
          />
          <ScoreSummaryCard
            currentScore={staffData.currentMonthAvg}
            maxScore={5}
            performance={staffData.performance}
          />
          <AttendanceCard />
        </div>

        {/* ROW 2: LEAVE TYPES (ULTRA PREMIUM) */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-200 overflow-hidden relative">
          <div className="flex items-center justify-between mb-3 px-2">
            <h2 className="text-sm font-semibold text-gray-700">Leave Balances</h2>
          </div>

          <div className="relative w-full overflow-hidden">
            {leaveTypes.length > 3 && (
              <>
                <div className="pointer-events-none absolute left-0 top-0 h-full w-16 bg-gradient-to-r from-white to-transparent z-10" />
                <div className="pointer-events-none absolute right-0 top-0 h-full w-16 bg-gradient-to-l from-white to-transparent z-10" />
              </>
            )}

            <div
              className={`flex gap-4 py-2 ${
                leaveTypes.length > 3
                  ? "animate-scroll whitespace-nowrap hover:[animation-play-state:paused]"
                  : "justify-center flex-wrap"
              }`}
            >
              {(leaveTypes.length > 3 ? [...leaveTypes, ...leaveTypes] : leaveTypes).map(
                (leave, idx) => {
                  const palette = PALETTES[idx % PALETTES.length];
                  return (
                    <div
                      key={idx}
                      className={`${
                        leaveTypes.length <= 3
                          ? "flex-1 min-w-[200px] max-w-[260px]"
                          : "min-w-[220px]"
                      } flex-shrink-0 transition-transform duration-300 hover:scale-[1.03]`}
                    >
                      <StatCard
                        title={`${leave.name} Leave`}
                        value={`${leave.value} / ${leave.total}`}
                        unit=""
                        icon={palette.icon}
                        iconBg={palette.bg}
                        iconColor={palette.color}
                        progressPercentage={(leave.value / leave.total) * 100}
                        progressColor={palette.accent}
                      />
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>

        {/* ROW 3: MONTHLY ATTENDANCE (SINGLE ROW SCROLL) */}
        <div className="w-full bg-white p-6 rounded-2xl shadow-md border border-gray-100 transition-all duration-300 hover:shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 px-1">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-teal-50 rounded-xl">
                <CheckCircle className="text-teal-600 w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-800 leading-tight">Monthly Attendance Tracking</h2>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  {new Date(currentYear, currentMonth).toLocaleString('default', { month: 'long' })} {currentYear} Log
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-[10px] font-black uppercase tracking-wider text-gray-400">
              <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span> Present</div>
              <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-indigo-500"></span> Late</div>
              <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-rose-500"></span> Absent</div>
              <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-amber-400"></span> Leave</div>
              <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-gray-400"></span> Weekend</div>
            </div>
          </div>

          {/* Activity Grid (Scrollable Single Row) */}
          <div className="overflow-x-auto pb-4 scrollbar-hide">
            <div className="flex gap-3 min-w-max px-1">
              {currentMonthDays.map((d) => (
                <div key={d.day} className="flex flex-col items-center gap-2 group relative">
                  <div 
                    className={`w-8 h-8 rounded-lg transition-all duration-300 group-hover:scale-110 group-hover:-translate-y-1 cursor-default shadow-sm flex-shrink-0
                    ${statusColors[d.status] || "bg-gray-100"}`}
                  />
                  <span className={`text-[9px] font-black transition-colors uppercase tabular-nums 
                    ${d.day === today ? 'text-teal-600' : 'text-gray-400 group-hover:text-gray-900'}`}>
                    {d.day.toString().padStart(2, '0')}
                  </span>
                  {d.day === today && <div className="absolute -top-1 -right-1 w-2 h-2 bg-teal-500 rounded-full border border-white" />}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ROW 4: CURRENT WEEK RATING (FULL WIDTH) */}
        <div className="w-full">
          <StatCard
            title="Current Week Rating"
            value={(staffData?.currentWeekRating ?? 0).toFixed(2)}
            unit="/5"
            icon={TrendingUp}
            iconBg="bg-orange-50"
            iconColor="text-orange-600"
            progressPercentage={Math.round(scoreProgress)}
            progressColor={scoreColor}
          />
        </div>

        {/* ROW 5: DETAILED ANALYTICS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <MonthPerformanceChart
            monthlyAverages={staffData.lastSixMonths}
            className="w-full h-full"
          />
          <KpiBreakdownCard
            data={staffData.scoringRates || []}
            staffData={staffData}
            className="w-full h-full"
          />
        </div>
      </div>

      <footer className="text-center text-xs text-gray-500 mt-10 pt-4 border-t border-gray-200">
        Evaluation data current as of {new Date(currentYear, currentMonth).toLocaleString("en-US", { month: "long", year: "numeric" })}.
      </footer>
    </div>
  </div>
);
}
