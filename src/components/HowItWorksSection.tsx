import React from "react";
import { Lock, MessageSquareText, Shield } from "lucide-react";

const STEPS = [
  {
    number: "01",
    title: "اختر الدولة أو الغرفة",
    description: "حدد دولتك لبدء تعارف عشوائي فردي، أو اختر إحدى غرف الدردشة العامة.",
  },
  {
    number: "02",
    title: "اتصال فوري ومباشر",
    description: "يبدأ الاتصال مباشرة بخادم صُدفة عبر قناة WebSocket سريعة دون تسجيل.",
  },
  {
    number: "03",
    title: "حوار نصي لحظي",
    description: "تحدث بعفوية مع الطرف الآخر أو مع المشاركين داخل الغرف في الوقت الفعلي.",
  },
  {
    number: "04",
    title: "حرية كاملة في التحكم",
    description: "يمكنك الانتقال إلى شخص آخر أو مغادرة الغرفة أو إنهاء الجلسة بضغطة واحدة.",
  },
];

export const HowItWorksSection: React.FC = () => {
  return (
    <div className="px-4 sm:px-6 pb-16 space-y-12">
      <section id="how-it-works" className="max-w-6xl mx-auto">
        <div className="mb-7">
          <p className="text-xs font-semibold text-[#f7c588] mb-2">تجربة سلسة من الخطوة الأولى</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#fff5ee]">
            كيف تعمل صُدفة؟
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STEPS.map((step) => (
            <div
              key={step.number}
              className="sodfa-surface rounded-2xl border border-white/10 p-6 flex flex-col justify-between"
            >
              <div>
                <span className="inline-block font-display text-2xl font-extrabold text-[#ec1d6e] mb-3 tabular-nums">
                  {step.number}.
                </span>
                <h3 className="font-display text-lg font-bold text-[#fff5ee] mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-[#cbbfe0] leading-relaxed m-0">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="privacy" className="max-w-6xl mx-auto">
        <div className="sodfa-surface rounded-3xl border border-white/10 p-6 sm:p-8 lg:p-10 grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#ec1d6e]/14 border border-[#ec1d6e]/30 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#ec1d6e]" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#fff5ee] mb-1.5">
                دخول مباشر دون تسجيل
              </h3>
              <p className="text-sm text-[#cbbfe0] leading-relaxed m-0">
                لا نطلب بريداً إلكترونياً أو رقم هاتف أو إنشاء حساب؛ ابدأ المحادثة مباشرة.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#7c2ae8]/16 border border-[#7c2ae8]/35 flex items-center justify-center shrink-0">
              <MessageSquareText className="w-5 h-5 text-[#c084fc]" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#fff5ee] mb-1.5">
                رسائل التعارف لا تُحفظ
              </h3>
              <p className="text-sm text-[#cbbfe0] leading-relaxed m-0">
                تنتقل رسائل التعارف العشوائي لحظياً عبر الاتصال المباشر وتُمحى فور انتهاء الجلسة.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#f7c588]/14 border border-[#f7c588]/30 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-[#f7c588]" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#fff5ee] mb-1.5">
                حماية ضد الإغراق وتحكم فوري
              </h3>
              <p className="text-sm text-[#cbbfe0] leading-relaxed m-0">
                قيود ذكية ضد الإغراق في الغرف العامة مع حرية إنهاء المحادثة أو الانتقال في أي لحظة.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
