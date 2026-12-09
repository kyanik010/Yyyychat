import React from "react";
import { Lock, MessageSquareText, RefreshCw, Shield } from "lucide-react";

const STEPS = [
  {
    number: "٠١",
    title: "اختر الدولة",
    description: "حدد الدولة العربية التي تفضلها من بين ٢٢ دولة عربية بوضوح وسهولة.",
  },
  {
    number: "٠٢",
    title: "ابحث عن شخص جديد",
    description: "اضغط على «ابحث عن شخص» ليبدأ الاتصال الفوري بخادم المطابقة دون خطوات إضافية.",
  },
  {
    number: "٠٣",
    title: "ابدأ المحادثة",
    description: "تحدث بعفوية عبر رسائل نصية فورية دون الحاجة إلى اسم أو حساب شخصي.",
  },
  {
    number: "٠٤",
    title: "انتقل في أي وقت",
    description: "يمكنك الانتقال إلى شخص آخر أو إنهاء المحادثة متى شئت بضغطة زر واحدة.",
  },
];

export const HowItWorksSection: React.FC = () => {
  return (
    <div className="px-4 sm:px-6 pb-20 space-y-16">
      <section id="how-it-works" className="max-w-6xl mx-auto">
        <div className="mb-8">
          <p className="text-xs font-semibold text-[#e8c96b] mb-2">تجربة سلسة من الخطوة الأولى</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f5f2eb]">
            كيف تعمل صُدفة؟
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STEPS.map((step) => (
            <div
              key={step.number}
              className="sodfa-glass rounded-2xl border border-white/8 p-6 flex flex-col justify-between"
            >
              <div>
                <span className="inline-block font-display text-2xl font-extrabold text-[#d4af37] mb-4 tabular-nums">
                  {step.number}
                </span>
                <h3 className="font-display text-lg font-bold text-[#f5f2eb] mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-[#b4b8c5] leading-relaxed m-0">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="privacy" className="max-w-6xl mx-auto">
        <div className="sodfa-glass rounded-3xl border border-white/10 p-6 sm:p-8 lg:p-10 grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#d4af37]/12 border border-[#d4af37]/25 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#e8c96b]" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#f5f2eb] mb-1.5">
                دخول مباشر دون تسجيل
              </h3>
              <p className="text-sm text-[#b4b8c5] leading-relaxed m-0">
                لا نطلب بريداً إلكترونياً أو رقم هاتف أو إنشاء حساب؛ ابدأ المحادثة مباشرة مع الحفاظ على خصوصيتك.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#d4af37]/12 border border-[#d4af37]/25 flex items-center justify-center shrink-0">
              <MessageSquareText className="w-5 h-5 text-[#e8c96b]" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#f5f2eb] mb-1.5">
                رسائل نصية لا تُحفظ
              </h3>
              <p className="text-sm text-[#b4b8c5] leading-relaxed m-0">
                تنتقل الرسائل لحظياً عبر الاتصال المباشر وتُمحى فور انتهاء الجلسة دون أرشيف أو سجل دائم.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#d4af37]/12 border border-[#d4af37]/25 flex items-center justify-center shrink-0">
              <div className="relative flex items-center justify-center">
                <Shield className="w-5 h-5 text-[#e8c96b]" />
                <RefreshCw className="w-2.5 h-2.5 text-[#090b10] absolute" />
              </div>
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#f5f2eb] mb-1.5">
                حوار آمن وتحكم فوري
              </h3>
              <p className="text-sm text-[#b4b8c5] leading-relaxed m-0">
                اتصال مباشر محمي عبر الخادم مع إمكانية إنهاء المحادثة أو الانتقال إلى شخص آخر في أي وقت.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
