"use client";
import React, { useState, useEffect } from 'react';

export default function LeavePolicy() {
  const [activeTab, setActiveTab] = useState(1);
  const [showToast, setShowToast] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // Master Toggle for Entitlement Content
  const [isEntitlementEnabled, setIsEntitlementEnabled] = useState(true);

  // State for Form Logic
  const [isCarryForward, setIsCarryForward] = useState(false);
  const [maxCarry, setMaxCarry] = useState(0);
  const [entitlementCycle, setEntitlementCycle] = useState('yearly');
  const [allowHalfDay, setAllowHalfDay] = useState(true);
  const [allowShortLeave, setAllowShortLeave] = useState(false);
  
  // Effective After State
  const [effectiveValue, setEffectiveValue] = useState(0);
  const [effectiveUnit, setEffectiveUnit] = useState('days');
  const [effectiveFrom, setEffectiveFrom] = useState('date of joining');

  // Experience Based Slabs State
  const [experienceSlabs, setExperienceSlabs] = useState([
    { id: 1, min: 0, max: 1, leaves: 12 },
    { id: 2, min: 2, max: 3, leaves: 15 }
  ]);

  // Applicability State
  const [applyTo, setApplyTo] = useState('all');

  const menuItems = [
    { 
        id: 1, 
        label: 'Standard Leaves', 
        desc: 'Fixed annual entitlement.',
        headerDesc: 'A simple policy with a fixed amount of leaves, such as 12 days per year'
    },
    { 
        id: 2, 
        label: 'Experience Based Leaves', 
        desc: 'Entitlement increases with tenure.',
        headerDesc: 'An advanced policy where leave days increase based on the employee\'s years of service'
    },
    { 
        id: 3, 
        label: 'Grant Based Leaves', 
        desc: 'Special leave granted for events.',
        headerDesc: 'A policy that credits special leave to specific employees based on a request'
    },
    { 
        id: 4, 
        label: 'Attendance Based Leaves', 
        desc: 'Earned leave based on days present.',
        headerDesc: 'A policy that credits leave to employees based on their worked hours or days'
    },
  ];

  const currentItem = menuItems.find(item => item.id === activeTab);

  // Slab Management
  const addSlab = () => {
    const lastSlab = experienceSlabs[experienceSlabs.length - 1];
    const newMin = lastSlab ? parseInt(lastSlab.max) + 1 : 0;
    setExperienceSlabs([...experienceSlabs, { id: Date.now(), min: newMin, max: newMin + 1, leaves: 0 }]);
  };

  const removeSlab = (id) => {
    if (experienceSlabs.length > 1) {
      setExperienceSlabs(experienceSlabs.filter(slab => slab.id !== id));
    }
  };

  const updateSlab = (id, field, value) => {
    setExperienceSlabs(experienceSlabs.map(slab => 
      slab.id === id ? { ...slab, [field]: value } : slab
    ));
  };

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
      
      {/* SUCCESS TOAST */}
      {showToast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[150] animate-in fade-in slide-in-from-top-6 duration-500">
          <div className="bg-white/90 backdrop-blur-2xl border border-white px-5 py-3 rounded-[20px] shadow-[0_15px_30px_rgba(0,0,0,0.06)] flex items-center gap-3">
            <div className="w-6 h-6 bg-[#34C759] rounded-full flex items-center justify-center text-white">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
            </div>
            <p className="text-[13px] font-bold">Policy Saved Successfully</p>
          </div>
        </div>
      )}

      {/* SIDEBAR */}
      <div className="w-[450px] p-12 flex flex-col border-r border-gray-200/50 bg-white/80 backdrop-blur-xl relative z-20">
        <div className="sticky top-12">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#86868B] mb-8 px-2">Leave Categories</h3>
          <div className="space-y-3">
            {menuItems.map((item) => (
              <button 
                key={item.id} 
                onClick={() => setActiveTab(item.id)} 
                className={`flex items-start w-full p-5 rounded-[24px] transition-all duration-500 ${activeTab === item.id ? 'bg-white shadow-[0_10px_25px_rgba(0,0,0,0.04)] translate-x-2' : 'hover:bg-white/50'}`}
              >
                <div className={`flex items-center justify-center min-w-[36px] h-[36px] rounded-full text-[14px] font-bold transition-colors ${activeTab === item.id ? 'bg-[#5B51EF] text-white' : 'bg-white border-2 border-gray-100 text-gray-300'}`}>
                  {item.id}
                </div>
                <div className="ml-5 flex flex-col text-left">
                  <span className={`text-[16px] transition-all ${activeTab === item.id ? 'font-bold text-[#1D1D1F]' : 'font-semibold text-[#86868B]'}`}>{item.label}</span>
                  {activeTab === item.id && <span className="text-[12px] mt-0.5 opacity-60 animate-in fade-in slide-in-from-left-2">{item.desc}</span>}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 overflow-y-auto">
        <div className="pt-16 px-16 pb-12">
            <h1 className="text-[48px] font-extrabold tracking-tight text-[#1D1D1F] leading-[1.1]">
                {currentItem.label}<span className="text-[#5B51EF]">.</span>
            </h1>
            <p className="mt-4 text-[16px] text-[#86868B] font-medium max-w-[650px] leading-relaxed">
                {currentItem.headerDesc}
            </p>
        </div>

        <div className="px-16 space-y-8 max-w-[1000px] pb-20">
          
          {/* 1. PRIMARY INFO */}
          <div className="bg-white rounded-[32px] p-8 shadow-[0_20px_40px_rgba(0,0,0,0.02)] border border-white">
            <div className="grid grid-cols-2 gap-8 mb-8">
              <div className="flex flex-col">
                <label className="text-[11px] font-bold text-[#424245] uppercase tracking-[0.15em] mb-3 ml-1">Name *</label>
                <input type="text" placeholder="e.g. Annual Leave" className="w-full h-12 px-5 rounded-[16px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF] outline-none text-[15px] font-medium transition-all" />
              </div>
              <div className="flex flex-col">
                <label className="text-[11px] font-bold text-[#424245] uppercase tracking-[0.15em] mb-3 ml-1">Code</label>
                <input type="text" placeholder="e.g. AL" className="w-full h-12 px-5 rounded-[16px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF] outline-none text-[15px] font-medium transition-all" />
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
              <textarea rows="3" className="w-full p-5 rounded-[16px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF] outline-none text-[15px] font-medium resize-none transition-all"></textarea>
            </div>
          </div>

          {/* 2. EFFECTIVE AFTER */}
          <div className="p-8 bg-white rounded-[32px] shadow-[0_10px_30px_rgba(0,0,0,0.02)] border border-white">
            <h4 className="text-[16px] font-bold text-[#1D1D1F] mb-6">Effective After</h4>
            <div className="flex items-center gap-4 flex-wrap">
                <input type="number" value={effectiveValue} onChange={(e) => setEffectiveValue(e.target.value)} className="w-20 h-12 px-4 rounded-[16px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF] outline-none text-[15px] font-bold transition-all" />
                <div className="relative">
                    <select value={effectiveUnit} onChange={(e) => setEffectiveUnit(e.target.value)} className="h-12 px-6 pr-10 rounded-[16px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF] outline-none text-[15px] font-medium appearance-none cursor-pointer transition-all">
                        <option value="days">days</option>
                        <option value="months">months</option>
                        <option value="years">years</option>
                    </select>
                </div>
                <span className="text-[13px] font-bold text-[#86868B] uppercase tracking-widest px-2">from</span>
                <div className="relative min-w-[200px]">
                    <select value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} className="w-full h-12 px-6 pr-10 rounded-[16px] bg-[#F5F5F7] border-2 border-transparent focus:bg-white focus:border-[#5B51EF] outline-none text-[15px] font-medium appearance-none cursor-pointer transition-all">
                        <option value="date of joining">date of joining</option>
                        <option value="date of confirmation">date of confirmation</option>
                    </select>
                </div>
            </div>
          </div>

          {/* 3. LEAVE ENTITLEMENT CARD */}
          <div className="p-8 bg-white rounded-[32px] shadow-[0_10px_30px_rgba(0,0,0,0.02)] border border-white">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <h4 className="text-[16px] font-bold text-[#1D1D1F]">
                    {activeTab === 2 ? 'Experience Slabs' : 'Leave Entitlement'}
                </h4>
                <p className="text-[12px] text-[#86868B] font-medium mt-1">Define how leaves are credited and used</p>
              </div>
              <div className="flex items-center gap-3 bg-[#F5F5F7] px-4 py-2 rounded-2xl">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#424245]">Enable</span>
                <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" checked={isEntitlementEnabled} onChange={() => setIsEntitlementEnabled(!isEntitlementEnabled)} />
                    <div className="w-10 h-5 bg-[#E9E9EB] rounded-full peer peer-checked:bg-[#5B51EF] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-5"></div>
                </label>
              </div>
            </div>

            {/* COLLAPSIBLE BODY BASED ON TOGGLE */}
            {isEntitlementEnabled && (
                <div className="animate-in slide-in-from-top-4 duration-500">
                    {activeTab === 2 ? (
                    /* TAB 2: EXPERIENCE SLABS */
                    <div className="space-y-4 mb-8">
                        {experienceSlabs.map((slab) => (
                        <div key={slab.id} className="flex items-end gap-4 p-6 rounded-[24px] bg-[#F8F9FB] border border-gray-100 transition-all hover:bg-white hover:shadow-md">
                            <div className="flex-1 grid grid-cols-3 gap-6">
                            <div className="flex flex-col gap-2">
                                <label className="text-[10px] font-bold text-[#86868B] uppercase tracking-wider ml-1">Min Yrs</label>
                                <input type="number" value={slab.min} onChange={(e) => updateSlab(slab.id, 'min', e.target.value)} className="w-full h-11 px-4 rounded-xl bg-white border-none shadow-sm text-[14px] font-bold" />
                            </div>
                            <div className="flex flex-col gap-2">
                                <label className="text-[10px] font-bold text-[#86868B] uppercase tracking-wider ml-1">Max Yrs</label>
                                <input type="number" value={slab.max} onChange={(e) => updateSlab(slab.id, 'max', e.target.value)} className="w-full h-11 px-4 rounded-xl bg-white border-none shadow-sm text-[14px] font-bold" />
                            </div>
                            <div className="flex flex-col gap-2">
                                <label className="text-[10px] font-bold text-[#86868B] uppercase tracking-wider ml-1">Leaves</label>
                                <input type="number" value={slab.leaves} onChange={(e) => updateSlab(slab.id, 'leaves', e.target.value)} className="w-full h-11 px-4 rounded-xl bg-white border-none shadow-sm text-[14px] font-bold" />
                            </div>
                            </div>
                            <button onClick={() => removeSlab(slab.id)} className="p-2.5 rounded-xl text-red-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                            </button>
                        </div>
                        ))}
                        <button onClick={addSlab} className="w-full py-4 rounded-[20px] border-2 border-dashed border-gray-200 text-[13px] font-bold text-[#86868B] hover:border-[#5B51EF] hover:text-[#5B51EF] transition-all flex items-center justify-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" /></svg>
                        Add Slab
                        </button>
                    </div>
                    ) : (
                    /* TAB 1: STANDARD ENTITLEMENT */
                    <div className="animate-in fade-in duration-300">
                        <div className="p-6 rounded-[24px] bg-[#F5F5F7]/50 mb-8">
                        <div className="flex items-center gap-3">
                            <span className="text-[14px] font-semibold text-[#86868B]">Leave of</span>
                            <input type="number" placeholder="0" className="w-20 h-10 text-center rounded-xl bg-white shadow-sm border-none font-bold outline-none focus:ring-2 focus:ring-[#5B51EF]" />
                            <span className="text-[14px] font-semibold text-[#86868B]">days</span>
                            <select value={entitlementCycle} onChange={(e) => setEntitlementCycle(e.target.value)} className="h-10 px-4 rounded-xl bg-white shadow-sm border-none font-bold text-[14px] cursor-pointer">
                            <option value="yearly">yearly</option>
                            <option value="monthly">monthly</option>
                            </select>
                        </div>
                        </div>

                        {/* USAGE RULES - ONLY ON STANDARD TAB */}
                        <div className="space-y-6 pt-6 border-t border-gray-100">
                        <div className="flex items-center justify-between">
                            <div>
                            <h4 className="text-[14px] font-bold text-[#1D1D1F]">Allow Half-Day Applications</h4>
                            <p className="text-[12px] text-[#86868B] font-medium">Employees can book 0.5 days (Morning/Afternoon)</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" className="sr-only peer" checked={allowHalfDay} onChange={() => setAllowHalfDay(!allowHalfDay)} />
                            <div className="w-11 h-6 bg-[#E9E9EB] rounded-full peer peer-checked:bg-[#34C759] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5"></div>
                            </label>
                        </div>

                        <div className="flex items-center justify-between">
                            <div>
                            <h4 className="text-[14px] font-bold text-[#1D1D1F]">Allow Short Leaves (Hourly)</h4>
                            <p className="text-[12px] text-[#86868B] font-medium">For quick breaks (e.g., 1-2 hours) without full-day deduction</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" className="sr-only peer" checked={allowShortLeave} onChange={() => setAllowShortLeave(!allowShortLeave)} />
                            <div className="w-11 h-6 bg-[#E9E9EB] rounded-full peer peer-checked:bg-[#34C759] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5"></div>
                            </label>
                        </div>
                        </div>
                    </div>
                    )}

                    {/* CARRY FORWARD - ALWAYS VISIBLE INSIDE ENABLED CARD */}
                    <div className={`pt-6 space-y-6 ${activeTab !== 2 ? 'border-t border-gray-100 mt-6' : ''}`}>
                    <div className="flex items-center justify-between">
                        <div>
                        <h4 className="text-[14px] font-bold text-[#1D1D1F]">Carry Forward</h4>
                        <p className="text-[12px] text-[#86868B] font-medium">Enable rollover for unused balance</p>
                        </div>
                        <div className="flex items-center gap-4">
                        {isCarryForward && (
                            <div className="flex items-center gap-2 animate-in zoom-in-95">
                            <span className="text-[11px] font-bold text-[#86868B] uppercase tracking-widest">Max Carry:</span>
                            <input type="number" value={maxCarry} onChange={(e) => setMaxCarry(e.target.value)} className="w-16 h-10 text-center rounded-xl bg-[#F5F5F7] font-bold text-[14px] outline-none border-none" />
                            </div>
                        )}
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" className="sr-only peer" checked={isCarryForward} onChange={() => setIsCarryForward(!isCarryForward)} />
                            <div className="w-11 h-6 bg-[#E9E9EB] rounded-full peer peer-checked:bg-[#34C759] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5"></div>
                        </label>
                        </div>
                    </div>
                    </div>
                </div>
            )}
          </div>

          {/* 4. APPLICABILITY */}
          <div className="bg-white rounded-[32px] p-8 shadow-[0_20px_40px_rgba(0,0,0,0.02)] border border-white">
            <h4 className="text-[16px] font-bold text-[#1D1D1F] mb-6">Applicability</h4>
            <div className="flex p-1 bg-[#F5F5F7] rounded-[18px] w-fit mb-6">
              <button onClick={() => setApplyTo('all')} className={`px-6 py-2 rounded-[14px] text-[13px] font-bold transition-all ${applyTo === 'all' ? 'bg-white text-[#5B51EF] shadow-sm' : 'text-[#86868B]'}`}>All Employees</button>
              <button onClick={() => setApplyTo('specific')} className={`px-6 py-2 rounded-[14px] text-[13px] font-bold transition-all ${applyTo === 'specific' ? 'bg-white text-[#5B51EF] shadow-sm' : 'text-[#86868B]'}`}>Specific Selection</button>
            </div>
            {applyTo === 'all' ? (
                <div className="p-4 rounded-[16px] bg-indigo-50/50 border border-indigo-100 flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-[#5B51EF] animate-pulse"></div>
                    <span className="text-[14px] font-semibold text-[#5B51EF]">Standard policy for the whole organization.</span>
                </div>
            ) : (
                <div className="relative">
                    <input type="text" placeholder="Search departments or roles..." className="w-full h-12 pl-12 pr-5 rounded-[16px] bg-[#F5F5F7] border-none outline-none text-[14px] font-medium" />
                    <svg className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                </div>
            )}
          </div>

          {/* 5. POLICY VALIDITY */}
          <div className="bg-white rounded-[32px] p-8 shadow-[0_20px_40px_rgba(0,0,0,0.02)] border border-white">
            <h4 className="text-[16px] font-bold text-[#1D1D1F] mb-6">Policy Validity</h4>
            <div className="grid grid-cols-2 gap-8">
              <div className="flex flex-col">
                <label className="text-[11px] font-bold text-[#86868B] uppercase tracking-[0.15em] mb-3 ml-1">Valid From</label>
                <input type="date" className="w-full h-12 px-5 rounded-[16px] bg-[#F5F5F7] border-none outline-none font-medium text-[14px]" />
              </div>
              <div className="flex flex-col">
                <label className="text-[11px] font-bold text-[#86868B] uppercase tracking-[0.15em] mb-3 ml-1">Expires On</label>
                <input type="date" className="w-full h-12 px-5 rounded-[16px] bg-[#F5F5F7] border-none outline-none font-medium text-[14px]" />
              </div>
            </div>
          </div>

          {/* ACTIONS */}
          <div className="flex items-center gap-4 pt-10">
            <button onClick={handleSave} className="px-12 py-4 bg-[#5B51EF] text-white text-[13px] font-bold rounded-[20px] shadow-xl hover:-translate-y-1 transition-all active:scale-95 uppercase tracking-widest">
              Save Policy
            </button>
            <button className="px-8 py-4 text-[13px] font-bold text-[#86868B] hover:text-[#1D1D1F] transition-colors uppercase tracking-widest">
              Discard Changes
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}