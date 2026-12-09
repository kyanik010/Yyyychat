import React, { useState } from "react";
import { Menu, X } from "lucide-react";
import { SodfaLogo } from "./SodfaLogo";

interface HeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  onStartClick: () => void;
  onOpenFeedback: () => void;
  unreadReplies: number;
}

const NAV_ITEMS = [
  { path: "/", label: "الرئيسية" },
  { path: "/random-chat", label: "الدردشة العشوائية" },
  { path: "/rooms", label: "غرف الدردشة" },
  { path: "/saudi-chat", label: "دردشة سعودية" },
  { path: "/privacy", label: "الخصوصية" },
];

export const Header: React.FC<HeaderProps> = ({
  currentPath,
  onNavigate,
  onStartClick,
  onOpenFeedback,
  unreadReplies,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b0714]/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, "/")}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec1d6e] rounded-xl whitespace-nowrap shrink-0"
          aria-label="صُدفة — الصفحة الرئيسية"
        >
          <SodfaLogo size="sm" />
        </a>

        <nav
          aria-label="التنقل الرئيسي"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#cbbfe0]"
        >
          {NAV_ITEMS.map((item) => {
            const active = currentPath === item.path;
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLinkClick(e, item.path)}
                aria-current={active ? "page" : undefined}
                className={`transition-colors whitespace-nowrap shrink-0 py-1 underline-offset-8 decoration-[#ec1d6e] ${
                  active ? "text-[#fff5ee] underline font-bold" : "hover:text-[#fff5ee] hover:underline"
                }`}
              >
                {item.label}
              </a>
            );
          })}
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

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onStartClick}
            className="min-h-[40px] px-4 sm:px-5 py-2 rounded-xl sodfa-cta-gradient text-white font-semibold text-xs sm:text-sm hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-[0_8px_22px_rgba(236,29,110,0.28)]"
          >
            ابدأ التعارف
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "إغلاق القائمة" : "فتح قائمة التنقل"}
            className="lg:hidden min-h-[40px] min-w-[40px] rounded-xl border border-white/12 bg-white/[0.04] text-[#fff5ee] flex items-center justify-center hover:border-[#ec1d6e]/50 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="قائمة الهاتف"
          className="lg:hidden border-t border-white/10 bg-[#0e091b] px-4 py-3 flex flex-col gap-1.5"
        >
          {NAV_ITEMS.map((item) => {
            const active = currentPath === item.path;
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLinkClick(e, item.path)}
                aria-current={active ? "page" : undefined}
                className={`min-h-[42px] px-3.5 rounded-xl flex items-center text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#ec1d6e]/16 text-[#fff5ee] border border-[#ec1d6e]/40"
                    : "text-[#cbbfe0] hover:bg-white/[0.04] hover:text-[#fff5ee]"
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenFeedback();
            }}
            className="min-h-[42px] px-3.5 rounded-xl flex items-center justify-between text-sm font-medium text-[#cbbfe0] hover:bg-white/[0.04] hover:text-[#fff5ee] cursor-pointer text-right"
          >
            <span>اقتراحاتكم – تواصل مع الإدارة</span>
            {unreadReplies > 0 && (
              <span className="text-xs font-bold text-[#f7c588] tabular-nums">
                ({unreadReplies})
              </span>
            )}
          </button>
        </nav>
      )}
    </header>
  );
};
