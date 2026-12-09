import React from "react";
import { SodfaLogo } from "./SodfaLogo";

interface HeaderProps {
  onStartClick: () => void;
  onOpenFeedback: () => void;
  unreadReplies: number;
}

export const Header: React.FC<HeaderProps> = ({
  onStartClick,
  onOpenFeedback,
  unreadReplies,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b0714]/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="#top"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec1d6e] rounded-xl whitespace-nowrap shrink-0"
          aria-label="صُدفة — الصفحة الرئيسية"
        >
          <SodfaLogo size="sm" />
        </a>

        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#cbbfe0]"
        >
          <a
            href="#countries"
            className="hover:text-[#fff5ee] hover:underline underline-offset-8 decoration-[#ec1d6e] transition-colors whitespace-nowrap shrink-0 py-1"
          >
            التعارف العشوائي
          </a>
          <a
            href="#rooms"
            className="hover:text-[#fff5ee] hover:underline underline-offset-8 decoration-[#ec1d6e] transition-colors whitespace-nowrap shrink-0 py-1"
          >
            غرف الدردشة
          </a>
          <a
            href="#how-it-works"
            className="hover:text-[#fff5ee] hover:underline underline-offset-8 decoration-[#ec1d6e] transition-colors whitespace-nowrap shrink-0 py-1"
          >
            كيف تعمل؟
          </a>
          <button
            type="button"
            onClick={onOpenFeedback}
            className="hover:text-[#fff5ee] hover:underline underline-offset-8 decoration-[#ec1d6e] transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer inline-flex items-center gap-1.5"
          >
            <span>اقتراحاتكم</span>
            {unreadReplies > 0 && (
              <span className="text-xs font-bold text-[#f7c588] tabular-nums">
                ({unreadReplies})
              </span>
            )}
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onStartClick}
            className="min-h-[40px] px-5 py-2 rounded-xl sodfa-cta-gradient text-white font-semibold text-sm hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-[0_8px_22px_rgba(236,29,110,0.28)]"
          >
            ابدأ التعارف
          </button>
        </div>
      </div>
    </header>
  );
};
