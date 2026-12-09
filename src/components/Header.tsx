import React from "react";
import { SodfaLogo } from "./SodfaLogo";

interface HeaderProps {
  onStartClick: () => void;
  onlineCount: number | null;
}

export const Header: React.FC<HeaderProps> = ({ onStartClick, onlineCount }) => {
  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-[#090b10]/85 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="#top"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]/70 rounded-xl whitespace-nowrap shrink-0"
          aria-label="صُدفة — الصفحة الرئيسية"
        >
          <SodfaLogo size="sm" showTagline />
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#b4b8c5]">
          <a
            href="#countries"
            className="hover:text-[#f5f2eb] transition-colors whitespace-nowrap shrink-0 py-1"
          >
            الدول العربية
          </a>
          <a
            href="#how-it-works"
            className="hover:text-[#f5f2eb] transition-colors whitespace-nowrap shrink-0 py-1"
          >
            كيف تعمل صُدفة؟
          </a>
          <a
            href="#privacy"
            className="hover:text-[#f5f2eb] transition-colors whitespace-nowrap shrink-0 py-1"
          >
            الخصوصية والأمان
          </a>
        </nav>

        <div className="flex items-center gap-4 shrink-0">
          {onlineCount !== null && (
            <span className="hidden sm:inline-block text-xs text-[#b4b8c5] tabular-nums whitespace-nowrap">
              {onlineCount.toLocaleString("ar")} متصل الآن
            </span>
          )}
          <button
            type="button"
            onClick={onStartClick}
            className="min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-l from-[#e8c96b] to-[#d4af37] text-[#090b10] font-semibold text-sm hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-[0_6px_20px_rgba(212,175,55,0.2)]"
          >
            ابدأ التعارف
          </button>
        </div>
      </div>
    </header>
  );
};
