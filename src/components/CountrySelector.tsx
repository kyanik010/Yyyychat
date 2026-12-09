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
    <section id="countries" className="px-4 sm:px-6 pb-16">
      <div className="max-w-6xl mx-auto sodfa-surface rounded-3xl border border-white/10 p-5 sm:p-8 lg:p-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-semibold text-[#f7c588] mb-2">
              التعارف العشوائي الفردي · ٢٢ دولة عربية
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#fff5ee] leading-snug">
              اختر الدولة وابدأ محادثة مباشرة
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#cbbfe0] max-w-2xl leading-relaxed">
              حدد الدولة العربية التي ترغب في البحث ضمنها، ثم اضغط على «ابحث عن شخص» للاتصال الفوري.
            </p>
          </div>

          {selectedCountry && (
            <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#ec1d6e]/12 border border-[#ec1d6e]/35 shrink-0">
              <ArabFlag code={selectedCountry.code} label={selectedCountry.nameAr} className="w-7 h-5" />
              <div className="text-sm">
                <span className="text-[#cbbfe0]">الدولة المختارة: </span>
                <strong className="text-[#fff5ee] font-semibold">{selectedCountry.nameAr}</strong>
              </div>
            </div>
          )}
        </div>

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
                className={`group relative min-h-[62px] px-3.5 py-3 rounded-2xl border text-right flex items-center gap-3 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec1d6e] ${
                  isSelected
                    ? "bg-[#ec1d6e]/16 border-[#ec1d6e] shadow-[0_8px_24px_rgba(236,29,110,0.2)]"
                    : "bg-white/[0.025] border-white/10 hover:bg-white/[0.06] hover:border-[#ec1d6e]/45"
                }`}
              >
                <ArabFlag
                  code={country.code}
                  label={country.nameAr}
                  className="w-8 h-[22px] shrink-0"
                />

                <span
                  className={`text-sm sm:text-[15px] font-semibold truncate transition-colors ${
                    isSelected ? "text-[#fff5ee]" : "text-[#e5dcef] group-hover:text-[#fff5ee]"
                  }`}
                >
                  {country.nameAr}
                </span>

                {isSelected && (
                  <span
                    className="mr-auto w-5 h-5 rounded-full bg-[#ec1d6e] text-white flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-8 pt-6 border-t border-white/10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div>
            {selectedCountry ? (
              <p className="text-sm sm:text-base text-[#fff5ee] font-medium flex flex-wrap items-center gap-2 m-0">
                <span>تم تحديد</span>
                <span className="text-[#f7c588] font-bold">{selectedCountry.nameAr}</span>
                <span className="text-[#cbbfe0]">— يمكنك تغيير الدولة أو بدء البحث الآن.</span>
              </p>
            ) : (
              <p
                className={`text-sm sm:text-base font-medium m-0 ${
                  selectionPromptError ? "text-[#fb7185]" : "text-[#cbbfe0]"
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
            className="min-h-[52px] px-8 py-3.5 rounded-2xl sodfa-cta-gradient text-white font-bold text-base inline-flex items-center justify-center gap-2.5 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer shrink-0 whitespace-nowrap shadow-[0_12px_30px_rgba(236,29,110,0.28)]"
          >
            <Search className="w-5 h-5" />
            <span>ابحث عن شخص</span>
          </button>
        </div>

        <div className="mt-5 flex items-start gap-2.5 text-xs sm:text-sm text-[#9e91b6] leading-relaxed">
          <Info className="w-4 h-4 text-[#f7c588] shrink-0 mt-0.5" />
          <p className="m-0">
            يتم ربطك مباشرةً عبر خادم المطابقة مع متصل من نفس الدولة المختارة، وتُعرض دولة
            الطرف الآخر فور بدء المحادثة.
          </p>
        </div>
      </div>
    </section>
  );
};
