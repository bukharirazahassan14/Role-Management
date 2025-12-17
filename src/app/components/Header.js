"use client";

import Image from "next/image";
import { useState, useRef, useEffect, useMemo } from "react";
import { FileText, Users, Settings } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";

const DEFAULT_AVATAR = "/avatar.png";

export default function Header({
  title = "Dashboard Overview",
  userName = "Super Admin",
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [showCard, setShowCard] = useState(false);
  const [storedName, setStoredName] = useState(userName);
  const [profileImage, setProfileImage] = useState(DEFAULT_AVATAR);

  // 🚀 START OF PERMISSION LOGIC
  const [navPermissions, setNavPermissions] = useState({
    payslip: false,
    generate: false,
    setup: false,
  });

  useEffect(() => {
    const accessData = JSON.parse(localStorage.getItem("userAccess") || "{}");
    const formAccess = accessData.formAccess || [];
    
    // ✅ Dynamically get activeForm ID from localStorage
    const activeFormId = localStorage.getItem("activeForm");

    if (activeFormId && formAccess.length > 0) {
      // ✅ Find the form object matching the activeForm ID
      const currentForm = formAccess.find(
        (f) => String(f.formId) === String(activeFormId)
      );

      if (currentForm) {
        if (currentForm.fullAccess) {
          setNavPermissions({ payslip: true, generate: true, setup: true });
        } else if (currentForm.partialAccess?.enabled) {
          const perms = currentForm.partialAccess.permissions || {};
          setNavPermissions({
            // Ensure these match the keys in your navPermissions state
            payslip: perms.payslipHistory || false,
            generate: perms.payslipGenerate || false,
            setup: perms.monthlySetup || false,
          });
        }
      }
    }
  }, []);
  // 🚀 END OF PERMISSION LOGIC

  const buttons = useMemo(() => [
    { key: "payslip", label: "Payslip", icon: FileText, route: "/main/Payslip" },
    { key: "generate", label: "Generate", icon: Users, route: "/main/Payslip-Generate" },
    { key: "setup", label: "Setup", icon: Settings, route: "/main/Payslip-Setup" },
  ], []);

  const [selected, setSelected] = useState(() => {
    const currentButton = buttons.find(btn => btn.route === pathname);
    return currentButton ? currentButton.key : "payslip";
  });

  useEffect(() => {
    const currentButton = buttons.find(btn => btn.route === pathname);
    if (currentButton) setSelected(currentButton.key);
  }, [pathname, buttons]);

  const menuRef = useRef(null);
  const cardRef = useRef(null);

  const handleImageError = () => setProfileImage(DEFAULT_AVATAR);

  useEffect(() => {
    const name = localStorage.getItem("userName");
    if (name) setStoredName(name);

    const userId = localStorage.getItem("loginID");
    if (userId) {
      setProfileImage(`/uploads/profiles/${userId}.png?v=${Date.now()}`);
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target) &&
        cardRef.current &&
        !cardRef.current.contains(event.target)
      ) {
        setOpen(false);
        setShowCard(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSignOut = () => {
    localStorage.removeItem("loginID");
    localStorage.removeItem("userName");
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  const createImage = (url) =>
    new Promise((resolve, reject) => {
      const img = new window.Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = url;
    });

  const handleImageUpload = async (e) => {
    try {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = async (event) => {
        const dataUrl = event.target.result;
        const img = await createImage(dataUrl);

        const canvasSize = 200;
        const canvas = document.createElement("canvas");
        canvas.width = canvasSize;
        canvas.height = canvasSize;
        const ctx = canvas.getContext("2d");

        const { width: iw, height: ih } = img;
        let sx = 0, sy = 0, sWidth = iw, sHeight = ih;

        if (iw > ih) {
          sWidth = ih;
          sx = (iw - ih) / 2;
        } else if (ih > iw) {
          sHeight = iw;
        }

        ctx.clearRect(0, 0, canvasSize, canvasSize);
        ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, canvasSize, canvasSize);

        canvas.toBlob(async (blob) => {
          if (!blob) return;
          const userId = localStorage.getItem("loginID");
          if (!userId) return alert("User not logged in.");

          const formData = new FormData();
          formData.append("file", blob, `${userId}.png`);
          formData.append("userId", userId);

          const res = await fetch("/api/upload", { method: "POST", body: formData });
          if (!res.ok) return alert("Upload failed");

          const data = await res.json();
          if (data?.filePath) setProfileImage(`${data.filePath}?v=${Date.now()}`);
        }, "image/png");
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error("Image upload error:", err);
    }
  };

  const handleButtonClick = (key, route) => {
    setSelected(key);
    router.push(route);
  };

  return (
    <header className="sticky top-0 z-10 bg-white shadow-md border-b border-gray-200">
      <div className="px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse"></div>
          <h2 className="text-2xl font-extrabold bg-gradient-to-r from-blue-600 to-indigo-500 bg-clip-text text-transparent">
            {title}
          </h2>
        </div>

        <div className="relative" ref={menuRef}>
          <div className="flex items-center gap-3 group">
            <span
              onClick={() => setOpen(!open)}
              className="text-lg font-semibold text-gray-700 group-hover:text-blue-600 transition cursor-pointer"
            >
              {storedName}
            </span>
            <div
              className="relative cursor-pointer transform transition-transform duration-300 hover:scale-110"
              onClick={() => setShowCard(!showCard)}
            >
              <Image
                src={profileImage}
                alt="User Avatar"
                width={45}
                height={45}
                className="border rounded-full shadow-sm object-cover object-top"
                key={profileImage}
                onError={handleImageError}
              />
              <span className="absolute bottom-0 right-0 block w-3 h-3 bg-blue-500 border-2 border-white rounded-full"></span>
            </div>
          </div>

          {open && (
            <div className="absolute right-0 mt-3 w-44 bg-white rounded-xl shadow-lg border overflow-hidden">
              <button
                onClick={handleSignOut}
                className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                🚪 Sign Out
              </button>
            </div>
          )}

          {showCard && (
            <div
              ref={cardRef}
              className="absolute right-0 mt-4 w-72 bg-white rounded-2xl shadow-xl border border-gray-100 p-5 transition-all duration-300"
            >
              <div className="flex flex-col items-center">
                <Image
                  src={profileImage}
                  alt="Profile Preview"
                  width={100}
                  height={100}
                  className="rounded-full border shadow-sm object-cover object-top transition-transform duration-300 hover:scale-105"
                  key={profileImage + "_card"}
                  onError={handleImageError}
                />
                <h3 className="mt-3 text-lg font-semibold text-gray-800">{storedName}</h3>
                <p className="text-sm text-gray-500 mb-3">Upload a new profile photo</p>
                <label className="cursor-pointer bg-blue-600 text-white text-sm px-4 py-2 rounded-md hover:bg-blue-700 transition">
                  Upload Image
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {title === "Payslips" && (
        <div className="px-6 flex flex-wrap items-center gap-4 border-t border-gray-200 pt-3 pb-3">
          {buttons.map((btn) => {
            const Icon = btn.icon;
            const isActive = selected === btn.key;
            // ✅ Button is enabled if permission state is true
            const isEnabled = navPermissions[btn.key] === true;

            return (
              <button
                key={btn.key}
                disabled={!isEnabled}
                onClick={() => handleButtonClick(btn.key, btn.route)}
                className={`flex items-center gap-2 px-5 py-2 rounded-lg font-medium transition-all duration-300 shadow-sm
                  ${isActive
                    ? "bg-indigo-600 text-white hover:bg-indigo-700"
                    : isEnabled 
                      ? "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      : "bg-gray-200 text-gray-400 cursor-not-allowed opacity-50"
                  }`}
              >
                <Icon size={18} />
                {btn.label}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}