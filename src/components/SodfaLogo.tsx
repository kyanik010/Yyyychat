import React from "react";
import {
  SODFA_BRAND_NAME,
  SODFA_LOGO_PNG_384,
  SODFA_LOGO_WEBP_128,
  SODFA_LOGO_WEBP_384,
} from "../config/brand";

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

  const pxSize = size === "sm" ? 36 : size === "lg" ? 64 : size === "hero" ? 128 : 44;
  const webpSrc = size === "hero" ? SODFA_LOGO_WEBP_384 : SODFA_LOGO_WEBP_128;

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
      <picture className="shrink-0">
        <source type="image/webp" srcSet={webpSrc} />
        <img
          src={SODFA_LOGO_PNG_384}
          alt={SODFA_BRAND_NAME}
          width={pxSize}
          height={pxSize}
          className={`${imageSizeClass} aspect-square object-contain shrink-0 bg-transparent`}
          decoding="async"
        />
      </picture>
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
