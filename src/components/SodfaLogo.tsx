import React from "react";

interface SodfaLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
}

export const SodfaLogo: React.FC<SodfaLogoProps> = ({ size = "md", showTagline = false }) => {
  const iconBoxClass =
    size === "sm" ? "w-8 h-8" : size === "lg" ? "w-14 h-14" : "w-10 h-10";
  const titleClass =
    size === "sm"
      ? "text-lg font-bold"
      : size === "lg"
      ? "text-2xl font-extrabold"
      : "text-xl font-bold";

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`${iconBoxClass} shrink-0 rounded-xl bg-gradient-to-br from-[#1b2030] to-[#0d1018] border border-[#d4af37]/35 shadow-sm flex items-center justify-center`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 40 40" className="w-[66%] h-[66%]">
          <path
            d="M20 7C27.2 7 33 12.2 33 18.7c0 6.5-5.8 11.7-13 11.7-2 0-3.9-.4-5.6-1.2L8 32l2.2-5.4C8.8 24.4 7 21.7 7 18.7 7 12.2 12.8 7 20 7z"
            fill="none"
            stroke="#e8c96b"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="18.7" r="3" fill="#d4af37" />
        </svg>
      </div>
      <div className="flex flex-col">
        <span className={`font-display tracking-tight text-[#f5f2eb] leading-none ${titleClass}`}>
          صُدفة
        </span>
        {showTagline && (
          <span className="mt-1 text-xs text-[#b4b8c5] leading-none hidden sm:block">
            قد تبدأ أجمل الحكايات بلقاء عابر
          </span>
        )}
      </div>
    </div>
  );
};
