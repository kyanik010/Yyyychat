import React, { useEffect, useState } from "react";
import { SODFA_BRAND_NAME, SODFA_LOGO_URL, SODFA_TAGLINE } from "../config/brand";

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const fadeDelay = prefersReduced ? 150 : 650;
    const endDelay = prefersReduced ? 220 : 920;

    const t1 = setTimeout(() => setFading(true), fadeDelay);
    const t2 = setTimeout(onComplete, endDelay);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onComplete]);

  return (
    <div
      onClick={onComplete}
      role="presentation"
      className={`fixed inset-0 z-50 sodfa-backdrop flex flex-col items-center justify-center px-6 transition-opacity duration-300 cursor-pointer ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="flex flex-col items-center text-center max-w-xs">
        <img
          src={SODFA_LOGO_URL}
          alt={SODFA_BRAND_NAME}
          className="w-32 h-32 sm:w-36 sm:h-36 aspect-square object-contain bg-transparent mb-4"
        />
        <p className="font-display text-2xl font-extrabold text-[#fff5ee] mb-1.5">
          {SODFA_BRAND_NAME}
        </p>
        <p className="text-sm text-[#cbbfe0] m-0">{SODFA_TAGLINE}</p>
      </div>
    </div>
  );
};
