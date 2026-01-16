"use client";
import React, { useState, useEffect } from 'react';

export default function LeavePolicy() {
  const [activeTab, setActiveTab] = useState(1);
  const [showToast, setShowToast] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // State for Form Logic
  const [isCarryForward, setIsCarryForward] = useState(false);
  const [maxCarry, setMaxCarry] = useState(0);
  const [entitlementCycle, setEntitlementCycle] = useState('yearly');
  const [allowHalfDay, setAllowHalfDay] = useState(true);
  const [allowShortLeave, setAllowShortLeave] = useState(false);
  
  // Applicability State
  const [applyTo, setApplyTo] = useState('all'); // 'all' or 'specific'

  const menuItems = [
    { 
        id: 1, 
        label: 'Standard Leaves', 
        desc: 'Fixed annual entitlement for all staff.',
        headerDesc: 'A simple policy with a fixed amount of leaves, such as 12 days per year'
    },
    { 
        id: 2, 
        label: 'Experience Based Leaves', 
        desc: 'Entitlement increases with tenure.',
        headerDesc: 'An advanced policy with a variable amount of leave based on the employee\'s years of experience'
    },
    { 
        id: 3, 
        label: 'Grant Based Leaves', 
        desc: 'Special leave granted for specific events.',
        headerDesc: 'A policy that credits special leave to specific employees based on a request, such as maternity leave'
    },
    { 
        id: 4, 
        label: 'Attendance Based Leaves', 
        desc: 'Earned leave based on days present.',
        headerDesc: 'A policy that credits leave to employees based on their worked hours or days'
    },
  ];

  const currentItem = menuItems.find(item => item.id === activeTab);

  const handleSave = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setShowToast(true);
    }, 1500);
  };

  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => setShowToast(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [showToast]);

  return (
    <div className="flex w-full min-h-screen bg-[#F5F5F7] text-[#1D1D1F] font-sans relative">
      
      {/* LOADING SPINNER */}
      {isLoading && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-white/40 backdrop-blur-md animate-in fade-in duration-300">
          <div className="flex flex-col items-center">
            <div className="relative w-12 h-12">
              <div className="absolute inset-0 rounded-full border-[2px] border-gray-100"></div>
              <div className="absolute inset-0 rounded-full border-[2px] border-t-[#5B51EF] border-r-transparent border-b-transparent border-l-transparent animate-spin"></div>
            </div>
            <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.2em] text-[#5B51EF] animate-pulse">Syncing Data</p>
          </div>
        </div>
      )}

      {/* SUCCESS TOAST */}
      {showToast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[150] animate-in fade-in slide-in-from-top-6 duration-500">
          <div className="bg-white/90 backdrop-blur-2xl border border-white px-5 py-3 rounded-[20px] shadow-[0_15px_30px_rgba(0,0,0,0.06)] flex items-center gap-3">
            <div className="w-6 h-6 bg-[#34C759] rounded-full flex items-center justify-center text-white">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
            </div>
            <p className="text-[13px] font-bold">Policy Saved</p>
          </div>
        </div>
      )}

      {/* SIDEBAR NAVIGATION */}
      <div className="w-[480px] p-12 flex flex-col border-r border-gray-200/50 bg-white/80 backdrop-blur-xl relative z-20">
        <div className="sticky top-12">
          <div className="mb-14 px-2">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#86868B] mb-2">Configuration</h3>
            <p className="text-[13px] text-gray-400 font-medium">Set your leaves logic</p>
          </div>
          
          <div className="space-y-3">
            {menuItems.map((item, index) => (
              <div key={item.id} className="relative group">
                {index !== menuItems.length - 1 && (
                  <div className="absolute left-[27px] top-[54px] w-[2px] h-[40px] bg-gray-100 transition-colors group-hover:bg-gray-200"></div>
                )}
                <button onClick={() => setActiveTab(item.id)} className={`flex items-start w-full p-5 rounded-[24px] transition-all duration-500 outline-none ${activeTab === item.id ? 'bg-white shadow-[0_10px_25px_rgba(0,0,0,0.04)] translate-x-2' : 'hover:bg-white/50'}`}>
                  <div className={`z-10 flex items-center justify-center min-w-[36px] h-[36px] rounded-full text-[14px] font-bold transition-all duration-500 ${activeTab === item.id ? 'bg-[#5B51EF] text-white shadow-lg' : 'bg-white border-2 border-gray-100 text-gray-300'}`}>
                    {item.id}
                  </div>
                  <div className="ml-5 flex flex-col text-left overflow-hidden">
                    <span className={`text-[16px] whitespace-nowrap transition-all ${activeTab === item.id ? 'font-bold text-[#1D1D1F]' : 'font-semibold text-[#86868B]'}`}>{item.label}</span>
                    {activeTab === item.id && <span className="text-[12px] mt-0.5 opacity-60 whitespace-nowrap">{item.desc}</span>}
                  </div>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* MAIN WORKSPACE */}
      <div className="flex-1 overflow-y-auto">
        {/* MODERN HEADER AREA */}
        <div className="relative pt-16 px-16 pb-12 overflow-hidden">
            <div className="absolute -left-20 top-0 w-[500px] h-[200px] bg-gradient-to-r from-indigo-100/50 to-transparent rounded-full blur-3xl -z-10 opacity-70"></div>
            
            <div className="relative flex flex-col animate-in fade-in slide-in-from-left-4 duration-500">
                <div className="flex items-center gap-4 mb-2">
                    <div className="h-[1px] w-12 bg-[#5B51EF]"></div>
                    <span className="text-[11px] font-bold text-[#5B51EF] uppercase tracking-[0.3em]">Policy Editor</span>
                </div>
                <h1 className="text-[48px] font-extrabold tracking-tight text-[#1D1D1F] leading-[1.1] max-w-[800px]">
                    {currentItem.label}
                    <span className="text-[#5B51EF] ml-1">.</span>
                </h1>
                <p className="mt-4 text-[16px] text-[#86868B] font-medium max-w-[650px] leading-relaxed">
                    {currentItem.headerDesc}
                </p>
            </div>
        </div>

        <div key={activeTab} className="px-16 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 max-w-[1000px]">
          
          {/* PRIMARY INFO CARD */}
          <div className="bg-white rounded-[32px] p-8 shadow-[0_20px_40px_rgba(0,0,0,0.02)] border border-white">
            <div className="grid grid-cols-2 gap-8 mb-8">
              <div className="flex flex-col">
                <label className="text-[11px] font-bold text-[#424245] uppercase tracking-[0.15em] mb-3 ml-1">Name *</label>
                <input type="text" placeholder={`${currentItem.label} Name`} className="w-full h-12 px-5 rounded-[16px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF] transition-all outline-none text-[15px] font-medium" />
              </div>
              <div className="flex flex-col">
                <label className="text-[11px] font-bold text-[#424245] uppercase tracking-[0.15em] mb-3 ml-1">Code</label>
                <input type="text" placeholder="e.g. CL" className="w-full h-12 px-5 rounded-[16px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF] outline-none text-[15px] font-medium" />
              </div>
            </div>

            <div className="flex flex-col mb-8">
              <label className="text-[11px] font-bold text-[#424245] uppercase tracking-[0.15em] mb-3 ml-1">Type *</label>
              <div className="relative">
                <select className="w-full h-12 px-5 rounded-[16px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF] outline-none text-[15px] font-medium appearance-none cursor-pointer">
                  <option>Paid</option>
                  <option>Unpaid</option>
                  <option>On Duty</option>
                  <option>Restricted Holiday</option>
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                </div>
              </div>
            </div>

            <div className="flex flex-col">
              <label className="text-[11px] font-bold text-[#424245] uppercase tracking-[0.15em] mb-3 ml-1">Description</label>
              <textarea rows="3" placeholder="Brief details about this leave policy..." className="w-full p-5 rounded-[16px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF] transition-all outline-none text-[15px] font-medium resize-none"></textarea>
            </div>
          </div>

          {/* COMBINED ENTITLEMENT & CARRY FORWARD CARD */}
          <div className="p-8 bg-white rounded-[32px] shadow-[0_10px_30px_rgba(0,0,0,0.02)] border border-white">
            <div className="mb-8">
              <h4 className="text-[16px] font-bold text-[#1D1D1F]">Leave Entitlement</h4>
              <p className="text-[13px] text-[#86868B] font-medium mt-1">Configure how many days are allocated and if they roll over</p>
            </div>

            <div className="p-6 rounded-[24px] bg-[#F5F5F7]/50 mb-8">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-[14px] font-semibold text-[#86868B]">Leave of</span>
                <input type="number" defaultValue="0" className="w-20 h-10 text-center rounded-xl bg-white shadow-sm border-none font-bold text-[15px] outline-none focus:ring-2 focus:ring-[#5B51EF]" />
                <span className="text-[14px] font-semibold text-[#86868B]">days</span>
                
                <select 
                  value={entitlementCycle}
                  onChange={(e) => setEntitlementCycle(e.target.value)}
                  className="h-10 px-4 rounded-xl bg-white shadow-sm border-none font-bold text-[14px] outline-none cursor-pointer"
                >
                  <option value="yearly">yearly</option>
                  <option value="monthly">monthly</option>
                </select>

                <span className="text-[14px] font-semibold text-[#86868B]">
                  {entitlementCycle === 'yearly' ? 'on 1st of Jan' : 'on 1st of every month'}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-gray-100 pt-8">
              <div className="flex flex-col">
                <h4 className="text-[14px] font-bold text-[#1D1D1F]">Carry Forward</h4>
                <p className="text-[12px] text-[#86868B] font-medium">Allow unused days to roll over to next cycle</p>
              </div>
              <div className="flex items-center gap-5">
                {isCarryForward && (
                  <div className="flex items-center gap-2 animate-in fade-in zoom-in-95">
                    <span className="text-[11px] font-bold text-[#424245] uppercase tracking-widest">Max:</span>
                    <input 
                      type="number" 
                      value={maxCarry} 
                      onChange={(e) => setMaxCarry(e.target.value)}
                      className="w-16 h-10 text-center rounded-xl bg-[#F5F5F7] border-none font-bold text-[14px] outline-none focus:ring-2 focus:ring-[#5B51EF]" 
                    />
                  </div>
                )}
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" checked={isCarryForward} onChange={() => setIsCarryForward(!isCarryForward)} />
                  <div className="w-11 h-6 bg-[#E9E9EB] rounded-full peer peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all duration-300 peer-checked:bg-[#34C759]"></div>
                </label>
              </div>
            </div>
          </div>

          {/* NEW USAGE RULES CARD (For Half Day / Short Leave) */}
          <div className="bg-white rounded-[32px] p-8 shadow-[0_20px_40px_rgba(0,0,0,0.02)] border border-white">
            <div className="mb-8">
                <h4 className="text-[16px] font-bold text-[#1D1D1F]">Usage Rules</h4>
                <p className="text-[13px] text-[#86868B] font-medium mt-1">Define how employees can consume this leave</p>
            </div>
            
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${allowHalfDay ? 'bg-indigo-50 text-[#5B51EF]' : 'bg-gray-50 text-gray-400'}`}>
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        </div>
                        <div>
                            <h5 className="text-[14px] font-bold text-[#1D1D1F]">Allow Half-Day Applications</h5>
                            <p className="text-[12px] text-[#86868B]">Employees can book 0.5 days (Morning/Afternoon)</p>
                        </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" checked={allowHalfDay} onChange={() => setAllowHalfDay(!allowHalfDay)} />
                        <div className="w-11 h-6 bg-[#E9E9EB] rounded-full peer peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all duration-300 peer-checked:bg-[#34C759]"></div>
                    </label>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${allowShortLeave ? 'bg-indigo-50 text-[#5B51EF]' : 'bg-gray-50 text-gray-400'}`}>
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                        </div>
                        <div>
                            <h5 className="text-[14px] font-bold text-[#1D1D1F]">Allow Short Leaves (Hourly)</h5>
                            <p className="text-[12px] text-[#86868B]">For quick breaks (e.g., 1-2 hours) without full-day deduction</p>
                        </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" checked={allowShortLeave} onChange={() => setAllowShortLeave(!allowShortLeave)} />
                        <div className="w-11 h-6 bg-[#E9E9EB] rounded-full peer peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all duration-300 peer-checked:bg-[#34C759]"></div>
                    </label>
                </div>
            </div>
          </div>

          {/* APPLICABILITY CARD */}
          <div className="bg-white rounded-[32px] p-8 shadow-[0_20px_40px_rgba(0,0,0,0.02)] border border-white">
            <div className="mb-6">
              <h4 className="text-[16px] font-bold text-[#1D1D1F]">Applicability</h4>
              <p className="text-[13px] text-[#86868B] font-medium mt-1">Specify who is eligible for this leave policy</p>
            </div>
            
            <div className="flex p-1.5 bg-[#F5F5F7] rounded-[20px] w-fit mb-6">
              <button 
                onClick={() => setApplyTo('all')}
                className={`px-6 py-2.5 rounded-[16px] text-[13px] font-bold transition-all duration-300 ${applyTo === 'all' ? 'bg-white text-[#5B51EF] shadow-sm' : 'text-[#86868B] hover:text-[#1D1D1F]'}`}
              >
                All Employees
              </button>
              <button 
                onClick={() => setApplyTo('specific')}
                className={`px-6 py-2.5 rounded-[16px] text-[13px] font-bold transition-all duration-300 ${applyTo === 'specific' ? 'bg-white text-[#5B51EF] shadow-sm' : 'text-[#86868B] hover:text-[#1D1D1F]'}`}
              >
                Specific Employees
              </button>
            </div>

            {applyTo === 'all' ? (
              <div className="animate-in fade-in slide-in-from-left-2">
                <div className="px-5 py-4 rounded-2xl bg-indigo-50/50 border border-indigo-100 flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-[#5B51EF] animate-pulse"></div>
                  <p className="text-[14px] font-semibold text-[#5B51EF]">Standard policy for the entire organization</p>
                </div>
              </div>
            ) : (
              <div className="animate-in fade-in slide-in-from-right-2">
                <div className="relative group">
                   <input 
                    type="text" 
                    placeholder="Search by name, department or role..." 
                    className="w-full h-12 pl-12 pr-5 rounded-[16px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF] outline-none text-[14px] font-medium transition-all"
                   />
                   <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                   </div>
                </div>
              </div>
            )}
          </div>

          {/* POLICY VALIDITY CARD */}
          <div className="bg-white rounded-[32px] p-8 shadow-[0_20px_40px_rgba(0,0,0,0.02)] border border-white">
            <div className="mb-8">
              <h4 className="text-[16px] font-bold text-[#1D1D1F]">Policy Validity</h4>
              <p className="text-[13px] text-[#86868B] font-medium mt-1">Enter a start and expiry date for this policy</p>
            </div>

            <div className="grid grid-cols-2 gap-8">
              <div className="flex flex-col">
                <label className="text-[11px] font-bold text-[#424245] uppercase tracking-[0.15em] mb-3 ml-1">Valid from</label>
                <input type="date" className="w-full h-12 px-5 rounded-[16px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF] outline-none text-[15px] font-medium appearance-none" />
              </div>
              <div className="flex flex-col">
                <label className="text-[11px] font-bold text-[#424245] uppercase tracking-[0.15em] mb-3 ml-1">Expires on</label>
                <input type="date" className="w-full h-12 px-5 rounded-[16px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF] outline-none text-[15px] font-medium appearance-none" />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 pt-6 pb-12">
            <button onClick={handleSave} className="px-10 py-4 bg-[#5B51EF] text-white text-[13px] font-bold rounded-[18px] hover:bg-[#4a42d4] transition-all shadow-lg shadow-indigo-100 hover:-translate-y-1 active:scale-95 uppercase tracking-[0.15em]">
              Save Policy
            </button>
            <button className="px-8 py-4 text-[13px] font-bold text-[#86868B] hover:text-[#1D1D1F] transition-colors uppercase tracking-[0.1em]">
              Discard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}