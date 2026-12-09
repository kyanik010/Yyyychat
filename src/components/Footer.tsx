import React from "react";
import { MessageSquareHeart } from "lucide-react";
import { SodfaLogo } from "./SodfaLogo";

interface FooterProps {
  onOpenFeedback: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenFeedback }) => {
  return (
    <footer className="border-t border-white/10 bg-[#08050f]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-right">
        <SodfaLogo size="sm" />
        <p className="text-xs sm:text-sm text-[#8f82a8] m-0">
          صُدفة · قد تبدأ أجمل الحكايات بلقاء عابر · كن لطيفاً مع من تحاوره على الجانب الآخر
        </p>
        <button
          type="button"
          onClick={onOpenFeedback}
          className="min-h-[40px] px-4 py-2 rounded-xl border border-white/12 bg-white/[0.03] text-xs sm:text-sm font-medium text-[#fff5ee] hover:border-[#ec1d6e]/50 hover:bg-[#ec1d6e]/10 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <MessageSquareHeart className="w-4 h-4 text-[#ec1d6e]" />
          <span>اقتراحاتكم – تواصل مع إدارة صُدفة</span>
        </button>
      </div>
    </footer>
  );
};
