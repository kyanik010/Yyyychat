import React from "react";
import { SODFA_BRAND_NAME, SODFA_LOGO_URL } from "../config/brand";

interface SodfaLogoProps {
  size?: "sm" | "md" | "lg" | "hero";
  showWordmark?: boolean;
  className?: string;
}

export const SodfaLogo: React.FC<SodfaLogoProps> = ({
  size = "md",
  showWordmark = true,
  className = "",
}) => {
  const imageSizeClass =
    size === "sm"
      ? "w-9 h-9"
      : size === "lg"
      ? "w-16 h-16"
      : size === "hero"
      ? "w-28 h-28 sm:w-32 sm:h-32"
      : "w-11 h-11";

  const wordmarkClass =
    size === "sm"
      ? "text-lg font-extrabold"
      : size === "lg"
      ? "text-2xl font-extrabold"
      : size === "hero"
      ? "text-3xl font-extrabold"
      : "text-xl font-extrabold";

  return (
    <span className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`}>
      <img
        src={SODFA_LOGO_URL}
        alt={SODFA_BRAND_NAME}
        className={`${imageSizeClass} aspect-square object-contain shrink-0 bg-transparent`}
        decoding="async"
      />
      {showWordmark && (
        <span
          className={`font-display tracking-tight text-[#fff5ee] leading-none whitespace-nowrap ${wordmarkClass}`}
        >
          {SODFA_BRAND_NAME}
        </span>
      )}
    </span>
  );
};
