import React from "react";
import { Home, MessageCirclePlus } from "lucide-react";
import type { ArabCountry } from "../types/chat";
import { ArabFlag } from "./ArabFlag";
import { SodfaLogo } from "./SodfaLogo";

interface EndedSummaryScreenProps {
  selectedCountry: ArabCountry | null;
  onStartNew: () => void;
  onHome: () => void;
}

export const EndedSummaryScreen: React.FC<EndedSummaryScreenProps> = ({
  selectedCountry,
  onStartNew,
  onHome,
}) => {
  return (
    <div className="min-h-[100dvh] sodfa-backdrop flex flex-col">
      <header className="border-b border-white/8 bg-[#090b10]/85 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <SodfaLogo size="sm" />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md sodfa-glass rounded-3xl border border-white/10 p-7 sm:p-9 text-center shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
          <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-[#d4af37]/12 border border-[#d4af37]/30 flex items-center justify-center">
            <MessageCirclePlus className="w-7 h-7 text-[#e8c96b]" />
          </div>

          <h1 className="font-display text-2xl font-bold text-[#f5f2eb] mb-2">
            تم إنهاء المحادثة
          </h1>
          <p className="text-sm text-[#b4b8c5] leading-relaxed mb-6">
            شكراً لاستخدامك صُدفة. تم إغلاق الاتصال بأمان ولم يتم حفظ أي سجل للرسائل.
          </p>

          {selectedCountry && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 mb-6 text-xs sm:text-sm text-[#d9dce5]">
              <ArabFlag code={selectedCountry.code} label={selectedCountry.nameAr} className="w-6 h-4" />
              <span>الدولة المختارة: {selectedCountry.nameAr}</span>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={onStartNew}
              className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-l from-[#e8c96b] to-[#d4af37] text-[#090b10] font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer hover:brightness-105 transition-all"
            >
              <MessageCirclePlus className="w-4 h-4" />
              <span>بدء محادثة جديدة</span>
            </button>

            <button
              type="button"
              onClick={onHome}
              className="w-full min-h-[48px] px-6 py-3 rounded-xl border border-white/12 bg-white/[0.03] text-[#f5f2eb] font-medium text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-white/[0.07] transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>العودة إلى الرئيسية</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
