//app/components/attendance/serverTime.js
"use server";

export async function getServerTime() {
  const now = new Date();
  
  // Format to PKT (UTC+5)
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const getPart = (type) => parts.find(p => p.type === type).value;
  
  // Construct a valid ISO string for PKT
  const pktIso = `${getPart('year')}-${getPart('month')}-${getPart('day')}T${getPart('hour')}:${getPart('minute')}:${getPart('second')}`;
  
  return {
    timestamp: new Date(pktIso).getTime(),
    formattedDate: `${getPart('day')} Dec 2025`, // Example static for demo, or dynamic
    fullPkt: pktIso
  };
}