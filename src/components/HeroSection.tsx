import React from "react";
import { ArrowDownLeft, ShieldCheck } from "lucide-react";

interface HeroSectionProps {
  onStartClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onStartClick }) => {
  return (
    <section id="top" className="relative pt-14 pb-12 sm:pt-20 sm:pb-16 px-4 sm:px-6 overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-72 max-w-2xl rounded-full bg-[#d4af37]/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative max-w-4xl mx-auto text-center">
        <p className="text-xs sm:text-sm font-medium text-[#e8c96b] tracking-wide mb-4">
          صُدفة · قد تبدأ أجمل الحكايات بلقاء عابر
        </p>

        <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.4rem] font-extrabold text-[#f5f2eb] leading-[1.22] text-balance mb-5">
          لقاء جديد.. وحكاية قد تبدأ صدفة
        </h1>

        <p className="max-w-2xl mx-auto text-base sm:text-lg text-[#b4b8c5] leading-[1.85] mb-9">
          اكتشف أشخاصاً جدد من مختلف أنحاء الوطن العربي، وابدأ محادثة عفوية قد تتحول إلى ذكرى جميلة.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 mb-10">
          <button
            type="button"
            onClick={onStartClick}
            className="w-full sm:w-auto min-h-[50px] px-8 py-3 rounded-xl bg-gradient-to-l from-[#e8c96b] to-[#d4af37] text-[#090b10] font-bold text-base inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer shadow-[0_10px_30px_rgba(212,175,55,0.22)]"
          >
            <span>ابدأ التعارف</span>
            <ArrowDownLeft className="w-4 h-4" />
          </button>

          <a
            href="#how-it-works"
            className="w-full sm:w-auto min-h-[50px] px-7 py-3 rounded-xl border border-white/15 bg-white/[0.03] text-[#f5f2eb] font-medium text-base inline-flex items-center justify-center hover:bg-white/[0.07] hover:border-[#d4af37]/40 transition-colors"
          >
            كيف تعمل صُدفة؟
          </a>
        </div>

        <div className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs sm:text-sm text-[#7c8294]">
          <span className="inline-flex items-center gap-1.5 text-[#b4b8c5]">
            <ShieldCheck className="w-4 h-4 text-[#d4af37]" />
            دون تسجيل أو حسابات
          </span>
          <span aria-hidden="true">·</span>
          <span>محادثات نصية فورية</span>
          <span aria-hidden="true">·</span>
          <span>لا تُحفظ الرسائل في أي سجل</span>
        </div>
      </div>
    </section>
  );
};
