import React from "react";
import { Waves, Palmtree, Briefcase, Stethoscope } from "lucide-react";

const BALANCE_DATA = [
  { type: "Sick", total: 20, used: 2, available: 15, carriedForward: 3, color: "text-cyan-500", bg: "bg-cyan-50", icon: <Waves size={18} /> },
  { type: "Annual", total: 25, used: 5, available: 20, carriedForward: 5, color: "text-emerald-500", bg: "bg-emerald-50", icon: <Palmtree size={18} /> },
  { type: "Casual", total: 10, used: 0, available: 10, carriedForward: 0, color: "text-amber-500", bg: "bg-amber-50", icon: <Briefcase size={18} /> },
  { type: "Medical", total: 5, used: 0, available: 5, carriedForward: 0, color: "text-rose-500", bg: "bg-rose-50", icon: <Stethoscope size={18} /> },
];

export default function LeaveBalanceView() {
  return (
    <div className="px-4 md:px-10 py-6 space-y-3 bg-[#f8fafc] min-h-[500px] animate-in fade-in duration-500">
      {BALANCE_DATA.map((item, index) => (
        <div 
          key={index} 
          className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow"
        >
          {/* Left Side: Category Name */}
          <div className="flex items-center gap-4">
            <div className={`p-2 rounded-lg ${item.bg} ${item.color}`}>
              {item.icon}
            </div>
            <span className="font-bold text-slate-700 text-[15px]">{item.type}</span>
          </div>

          {/* Right Side Group: Stats + Apply Button */}
          <div className="flex items-center gap-6 md:gap-10">
            
            {/* Compact Stats Row */}
            <div className="flex items-center gap-6 md:gap-8 text-center">
              
              {/* Total */}
              <div className="flex flex-col items-center min-w-[60px]">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight mb-0.5">Total</span>
                <span className="text-[14px] font-bold text-slate-800">{item.total}</span>
              </div>

              {/* Used */}
              <div className="flex flex-col items-center min-w-[60px]">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight mb-0.5">Used</span>
                <span className="text-[14px] font-bold text-rose-500">{item.used}</span>
              </div>

              {/* Available */}
              <div className="flex flex-col items-center min-w-[60px]">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight mb-0.5">Available</span>
                <span className="text-[14px] font-bold text-emerald-600">{item.available}</span>
              </div>

              {/* Carried Forward */}
              <div className="flex flex-col items-center min-w-[90px]">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight mb-0.5">Carried Forward</span>
                <span className="text-[14px] font-bold text-blue-500">{item.carriedForward}</span>
              </div>
              
            </div>

            {/* Apply Button */}
            <button className="hidden lg:block border border-blue-400 text-blue-500 px-6 py-1.5 rounded-lg text-[13px] font-bold hover:bg-blue-50 transition-colors whitespace-nowrap">
              Apply Leave
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}