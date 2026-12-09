import React from "react";
import { MessageSquareHeart } from "lucide-react";
import { SodfaLogo } from "./SodfaLogo";

interface FooterProps {
  onNavigate: (path: string) => void;
  onOpenFeedback: () => void;
}

const FOOTER_LINKS = [
  { path: "/", label: "الرئيسية" },
  { path: "/random-chat", label: "دردشة عشوائية" },
  { path: "/rooms", label: "غرف الدردشة" },
  { path: "/saudi-chat", label: "دردشة سعودية والخليج" },
  { path: "/privacy", label: "الخصوصية والأمان" },
];

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenFeedback }) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer className="border-t border-white/10 bg-[#08050f]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-right">
          <SodfaLogo size="sm" />

          <nav
            aria-label="روابط صفحات صُدفة"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#cbbfe0]"
          >
            {FOOTER_LINKS.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLinkClick(e, item.path)}
                className="hover:text-[#fff5ee] hover:underline underline-offset-4 decoration-[#ec1d6e] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <button
            type="button"
            onClick={onOpenFeedback}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-white/12 bg-white/[0.03] text-xs sm:text-sm font-medium text-[#fff5ee] hover:border-[#ec1d6e]/50 hover:bg-[#ec1d6e]/10 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <MessageSquareHeart className="w-4 h-4 text-[#ec1d6e]" />
            <span>اقتراحاتكم – تواصل مع إدارة صُدفة</span>
          </button>
        </div>

        <p className="text-xs text-[#8f82a8] text-center md:text-right m-0">
          صُدفة · قد تبدأ أجمل الحكايات بلقاء عابر · كن لطيفاً مع من تحاوره على الجانب الآخر
        </p>
      </div>
    </footer>
  );
};
