import React from "react";
import { Check, Info, Search } from "lucide-react";
import { ARAB_COUNTRIES } from "../data/arabCountries";
import type { ArabCountry } from "../types/chat";
import { ArabFlag } from "./ArabFlag";

interface CountrySelectorProps {
  selectedCountry: ArabCountry | null;
  onSelectCountry: (country: ArabCountry) => void;
  onSearchClick: () => void;
  selectionPromptError: boolean;
}

export const CountrySelector: React.FC<CountrySelectorProps> = ({
  selectedCountry,
  onSelectCountry,
  onSearchClick,
  selectionPromptError,
}) => {
  return (
    <section id="countries" className="px-4 sm:px-6 pb-16 sm:pb-20">
      <div className="max-w-6xl mx-auto sodfa-glass rounded-3xl border border-white/10 p-5 sm:p-8 lg:p-10 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-semibold text-[#e8c96b] mb-2">
              الوطن العربي · ٢٢ دولة عربية
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f5f2eb] leading-snug">
              اختر الدولة العربية
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#b4b8c5] max-w-2xl leading-relaxed">
              حدد الدولة التي ترغب بالتعارف مع أشخاص منها، ثم اضغط على «ابحث عن شخص» للبدء.
            </p>
          </div>

          {selectedCountry && (
            <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#d4af37]/10 border border-[#d4af37]/35 shrink-0">
              <ArabFlag code={selectedCountry.code} label={selectedCountry.nameAr} className="w-7 h-5" />
              <div className="text-sm">
                <span className="text-[#b4b8c5]">الدولة المختارة: </span>
                <strong className="text-[#f5f2eb] font-semibold">{selectedCountry.nameAr}</strong>
              </div>
            </div>
          )}
        </div>

        {/* 22 Arab Countries Grid */}
        <div
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3"
          role="radiogroup"
          aria-label="قائمة الدول العربية"
        >
          {ARAB_COUNTRIES.map((country) => {
            const isSelected = selectedCountry?.code === country.code;
            return (
              <button
                key={country.code}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelectCountry(country)}
                className={`group relative min-h-[64px] px-3.5 py-3 rounded-2xl border text-right flex items-center gap-3 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8c96b] ${
                  isSelected
                    ? "bg-[#d4af37]/15 border-[#d4af37] shadow-[0_0_0_1px_rgba(212,175,55,0.45),0_10px_25px_rgba(212,175,55,0.14)]"
                    : "bg-white/[0.025] border-white/8 hover:bg-white/[0.06] hover:border-[#d4af37]/40"
                }`}
              >
                <ArabFlag
                  code={country.code}
                  label={country.nameAr}
                  className="w-8 h-[22px] shrink-0"
                />

                <span
                  className={`text-sm sm:text-[15px] font-semibold truncate transition-colors ${
                    isSelected ? "text-[#f5f2eb]" : "text-[#d9dce5] group-hover:text-[#f5f2eb]"
                  }`}
                >
                  {country.nameAr}
                </span>

                {isSelected && (
                  <span
                    className="mr-auto w-5 h-5 rounded-full bg-[#d4af37] text-[#090b10] flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Selection status & Search CTA */}
        <div className="mt-8 pt-6 border-t border-white/8 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="space-y-1">
            {selectedCountry ? (
              <p className="text-sm sm:text-base text-[#f5f2eb] font-medium flex items-center gap-2">
                <span>تم تحديد</span>
                <span className="text-[#e8c96b] font-bold">{selectedCountry.nameAr}</span>
                <span className="text-[#b4b8c5]">— يمكنك تغيير الدولة أو بدء البحث الآن.</span>
              </p>
            ) : (
              <p
                className={`text-sm sm:text-base font-medium ${
                  selectionPromptError ? "text-[#fb7185]" : "text-[#b4b8c5]"
                }`}
              >
                {selectionPromptError
                  ? "الرجاء اختيار إحدى الدول العربية أعلاه أولاً ثم الضغط على «ابحث عن شخص»."
                  : "اضغط على أي دولة عربية لتحديدها قبل بدء المحادثة."}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onSearchClick}
            className="min-h-[52px] px-8 py-3.5 rounded-2xl bg-gradient-to-l from-[#e8c96b] to-[#d4af37] text-[#090b10] font-bold text-base inline-flex items-center justify-center gap-2.5 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer shrink-0 shadow-[0_12px_30px_rgba(212,175,55,0.24)]"
          >
            <Search className="w-5 h-5" />
            <span>ابحث عن شخص</span>
          </button>
        </div>

        {/* Honest Server Protocol Transparency Note */}
        <div className="mt-6 rounded-2xl border border-white/8 bg-[#090b10]/55 px-4 py-3.5 flex items-start gap-3 text-xs sm:text-sm text-[#9ca3b5] leading-relaxed">
          <Info className="w-4 h-4 text-[#d4af37] shrink-0 mt-1" />
          <p className="m-0">
            <strong className="text-[#e6e1d5] font-semibold">تنبيه شفاف حول المطابقة:</strong>{" "}
            يُحفظ اختيارك للدولة في الواجهة، غير أن خادم المطابقة الأصلي لا يتيح حالياً تمرير معامل الدولة في بروتوكول البحث ويجري الربط عشوائياً بين المتصلين. عند بدء أي محادثة، ستعرض لك «صُدفة» الدولة الفعلية للطرف الآخر كما يرسلها الخادم مباشرة.
          </p>
        </div>
      </div>
    </section>
  );
};
