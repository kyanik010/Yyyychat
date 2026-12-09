import React from "react";
import {
  ArrowLeft,
  ChevronLeft,
  Lock,
  MessageSquareHeart,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { getChatRoomById, type ChatRoomDefinition } from "../../shared/rooms";
import { getArabCountryByCode } from "../data/arabCountries";
import type { ArabCountry } from "../types/chat";
import { ArabFlag } from "./ArabFlag";
import { CountrySelector } from "./CountrySelector";
import { RoomsSection } from "./RoomsSection";

interface PageLinkProps {
  href: string;
  onNavigate: (path: string) => void;
  className?: string;
  children: React.ReactNode;
}

const SpaLink: React.FC<PageLinkProps> = ({ href, onNavigate, className = "", children }) => (
  <a
    href={href}
    onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      onNavigate(href);
    }}
    className={className}
  >
    {children}
  </a>
);

const Breadcrumb: React.FC<{ currentLabel: string; onNavigate: (path: string) => void }> = ({
  currentLabel,
  onNavigate,
}) => (
  <nav
    aria-label="مسار التنقل"
    className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-2 flex items-center gap-2 text-xs sm:text-sm text-[#8f82a8]"
  >
    <SpaLink href="/" onNavigate={onNavigate} className="hover:text-[#fff5ee] transition-colors">
      الرئيسية
    </SpaLink>
    <ChevronLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    <span className="text-[#f7c588] font-medium">{currentLabel}</span>
  </nav>
);

interface RandomChatPageProps {
  selectedCountry: ArabCountry | null;
  onSelectCountry: (country: ArabCountry) => void;
  onSearchClick: () => void;
  selectionPromptError: boolean;
  onlineCount: number | null;
  onNavigate: (path: string) => void;
}

export const RandomChatPage: React.FC<RandomChatPageProps> = ({
  selectedCountry,
  onSelectCountry,
  onSearchClick,
  selectionPromptError,
  onlineCount,
  onNavigate,
}) => {
  return (
    <div className="pb-12">
      <Breadcrumb currentLabel="الدردشة العشوائية" onNavigate={onNavigate} />

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-8">
        <div className="sodfa-surface rounded-3xl border border-white/10 p-6 sm:p-10">
          <p className="text-xs sm:text-sm font-semibold text-[#f7c588] mb-2">
            تعارف فوري ١-على-١ · دون حسابات
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#fff5ee] leading-tight mb-4">
            دردشة عشوائية عربية فورية بدون تسجيل
          </h1>
          <p className="text-sm sm:text-base text-[#cbbfe0] leading-[1.9] max-w-3xl m-0">
            ابدأ محادثة نصية عشوائية مباشرة مع متصل من الدولة العربية التي تختارها. لا تطلب منصة
            صُدفة إنشاء حساب أو رقم هاتف أو بريد إلكتروني، وتُحذف رسائل المحادثة الفردية فور
            انتهاء الجلسة.
          </p>
          {onlineCount !== null && (
            <p className="mt-4 text-xs sm:text-sm text-[#f7c588] font-semibold tabular-nums m-0">
              المتصلون في التعارف العشوائي الآن: {onlineCount.toLocaleString("ar")}
            </p>
          )}
        </div>
      </section>

      <CountrySelector
        selectedCountry={selectedCountry}
        onSelectCountry={onSelectCountry}
        onSearchClick={onSearchClick}
        selectionPromptError={selectionPromptError}
      />

      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="sodfa-surface rounded-3xl border border-white/10 p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <h2 className="font-display text-lg font-bold text-[#fff5ee] mb-2">
              لماذا يختار المستخدمون التعارف في صُدفة؟
            </h2>
            <p className="text-sm text-[#cbbfe0] leading-relaxed m-0">
              تتصل مباشرة بخادم المطابقة دون وسطاء أو قوائم انتظار معقدة، مع عرض دولة المحاور
              بوضوح منذ اللحظة الأولى.
            </p>
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#fff5ee] mb-2">
              هل تفضل الحوار الجماعي؟
            </h3>
            <p className="text-sm text-[#cbbfe0] leading-relaxed mb-3">
              يمكنك الدخول إلى ٢٤ غرفة دردشة عربية عامة ومباشرة تضم متواجدين من مختلف الدول.
            </p>
            <SpaLink
              href="/rooms"
              onNavigate={onNavigate}
              className="text-sm font-semibold text-[#f7c588] hover:underline inline-flex items-center gap-1.5"
            >
              <span>تصفح غرف الدردشة</span>
              <ArrowLeft className="w-4 h-4" />
            </SpaLink>
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#fff5ee] mb-2">
              دردشة السعودية والخليج
            </h3>
            <p className="text-sm text-[#cbbfe0] leading-relaxed mb-3">
              انتقل إلى صفحة شات السعودية والخليج للبدء الفوري مع متصلين من المملكة ودول الخليج.
            </p>
            <SpaLink
              href="/saudi-chat"
              onNavigate={onNavigate}
              className="text-sm font-semibold text-[#f7c588] hover:underline inline-flex items-center gap-1.5"
            >
              <span>دخول دردشة السعودية والخليج</span>
              <ArrowLeft className="w-4 h-4" />
            </SpaLink>
          </div>
        </div>
      </section>
    </div>
  );
};

interface RoomsPageProps {
  roomCounts: Record<string, number>;
  nickname: string;
  onNicknameChange: (value: string) => void;
  onEnterRoom: (room: ChatRoomDefinition) => void;
  onNavigate: (path: string) => void;
}

export const RoomsPage: React.FC<RoomsPageProps> = ({
  roomCounts,
  nickname,
  onNicknameChange,
  onEnterRoom,
  onNavigate,
}) => {
  return (
    <div className="pb-12">
      <Breadcrumb currentLabel="غرف الدردشة" onNavigate={onNavigate} />

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-8">
        <div className="sodfa-surface rounded-3xl border border-white/10 p-6 sm:p-10">
          <p className="text-xs sm:text-sm font-semibold text-[#f7c588] mb-2">
            غرف جماعية مباشرة · عداد لحظي
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#fff5ee] leading-tight mb-4">
            غرف الدردشة العربية العامة والمباشرة
          </h1>
          <p className="text-sm sm:text-base text-[#cbbfe0] leading-[1.9] max-w-3xl m-0">
            اختر بين الغرفة العربية العامة وغرفة التعارف أو غرف الدول العربية الـ٢٢. يمكنك تحديد
            لقب اختياري والدخول فوراً إلى المحادثة الجماعية دون تسجيل، مع حماية تلقائية ضد الإغراق.
          </p>
        </div>
      </section>

      <RoomsSection
        roomCounts={roomCounts}
        nickname={nickname}
        onNicknameChange={onNicknameChange}
        onEnterRoom={onEnterRoom}
      />

      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="sodfa-surface rounded-3xl border border-white/10 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-lg font-bold text-[#fff5ee] mb-1.5">
              تبحث عن محادثة فردية خاصة؟
            </h2>
            <p className="text-sm text-[#cbbfe0] m-0">
              انتقل إلى التعارف العشوائي ١-على-١ أو اقرأ إرشادات الخصوصية والأمان في صُدفة.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <SpaLink
              href="/random-chat"
              onNavigate={onNavigate}
              className="min-h-[44px] px-5 py-2.5 rounded-xl sodfa-cta-gradient text-white text-sm font-bold inline-flex items-center gap-2"
            >
              <span>الدردشة العشوائية</span>
              <ArrowLeft className="w-4 h-4" />
            </SpaLink>
            <SpaLink
              href="/privacy"
              onNavigate={onNavigate}
              className="min-h-[44px] px-5 py-2.5 rounded-xl border border-white/15 bg-white/[0.04] text-[#fff5ee] text-sm font-semibold inline-flex items-center"
            >
              الخصوصية والأمان
            </SpaLink>
          </div>
        </div>
      </section>
    </div>
  );
};

interface SaudiChatPageProps {
  roomCounts: Record<string, number>;
  onStartCountryChat: (country: ArabCountry) => void;
  onEnterRoom: (room: ChatRoomDefinition) => void;
  onNavigate: (path: string) => void;
}

const GULF_CODES = ["SA", "AE", "KW", "QA", "BH", "OM"] as const;

export const SaudiChatPage: React.FC<SaudiChatPageProps> = ({
  roomCounts,
  onStartCountryChat,
  onEnterRoom,
  onNavigate,
}) => {
  const saCountry = getArabCountryByCode("SA");
  const saRoom = getChatRoomById("country-sa");
  const saRoomCount = roomCounts["country-sa"] ?? 0;

  return (
    <div className="pb-14">
      <Breadcrumb currentLabel="دردشة سعودية والخليج" onNavigate={onNavigate} />

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-10">
        <div className="sodfa-surface rounded-3xl border border-[#ec1d6e]/30 p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-2.5 mb-3">
            <ArabFlag code="SA" label="السعودية" className="w-8 h-[22px]" />
            <span className="text-xs sm:text-sm font-semibold text-[#f7c588]">
              السعودية والخليج العربي · دخول مباشر بدون تسجيل
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#fff5ee] leading-tight mb-4">
            دردشة سعودية وشات السعودية والخليج المباشر
          </h1>
          <p className="text-sm sm:text-lg text-[#cbbfe0] leading-[1.9] max-w-3xl mb-7">
            تواصل فوراً عبر شات السعودية ودردشة خليجية حديثة دون الحاجة لتسجيل حساب أو رقم جوال.
            اختر بين التعارف العشوائي الفردي ١-على-١ أو الانضمام مباشرة إلى غرفة السعودية وغرف دول
            الخليج العامة.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {saCountry && (
              <button
                type="button"
                onClick={() => onStartCountryChat(saCountry)}
                className="min-h-[50px] px-7 py-3 rounded-xl sodfa-cta-gradient text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 hover:brightness-110 transition-all cursor-pointer shadow-[0_12px_30px_rgba(236,29,110,0.28)]"
              >
                <Sparkles className="w-4 h-4" />
                <span>ابدأ دردشة عشوائية في السعودية الآن</span>
              </button>
            )}

            {saRoom && (
              <button
                type="button"
                onClick={() => onEnterRoom(saRoom)}
                className="min-h-[50px] px-7 py-3 rounded-xl border border-white/15 bg-white/[0.05] text-[#fff5ee] font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 hover:border-[#ec1d6e]/50 hover:bg-white/[0.08] transition-colors cursor-pointer"
              >
                <MessagesSquare className="w-4 h-4 text-[#f7c588]" />
                <span>دخول غرفة السعودية العامة ({saRoomCount.toLocaleString("ar")} موجود)</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-10">
        <div className="sodfa-surface rounded-3xl border border-white/10 p-6 sm:p-8">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#fff5ee] mb-2">
            التواصل السريع في دول الخليج العربي
          </h2>
          <p className="text-sm text-[#cbbfe0] mb-6">
            اختر دولتك للبدء الفوري في التعارف العشوائي أو الدخول إلى غرفتها العامة:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {GULF_CODES.map((code) => {
              const country = getArabCountryByCode(code);
              const room = getChatRoomById(`country-${code.toLowerCase()}`);
              if (!country || !room) return null;
              const count = roomCounts[room.id] ?? 0;

              return (
                <article
                  key={code}
                  className="rounded-2xl border border-white/10 bg-white/[0.025] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-2.5">
                        <ArabFlag code={country.code} label={country.nameAr} className="w-7 h-5" />
                        <h3 className="font-display text-lg font-bold text-[#fff5ee] m-0">
                          شات {country.nameAr}
                        </h3>
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-[#f7c588] tabular-nums">
                        <Users className="w-3.5 h-3.5" />
                        <span>{count.toLocaleString("ar")}</span>
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#cbbfe0] leading-relaxed m-0">
                      تعارف فردي مباشر أو دخول فوري إلى {room.nameAr} مع متحدثين من {country.nameAr}.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onStartCountryChat(country)}
                      className="min-h-[40px] px-3 rounded-xl sodfa-cta-gradient text-white text-xs font-bold hover:brightness-110 transition-all cursor-pointer"
                    >
                      تعارف فردي
                    </button>
                    <button
                      type="button"
                      onClick={() => onEnterRoom(room)}
                      className="min-h-[40px] px-3 rounded-xl border border-white/15 bg-white/[0.04] text-[#fff5ee] text-xs font-semibold hover:border-[#ec1d6e]/50 transition-colors cursor-pointer"
                    >
                      دخول الغرفة
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="sodfa-surface rounded-3xl border border-white/10 p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#fff5ee]">
            أسئلة شائعة حول شات السعودية والخليج في صُدفة
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <article className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
              <h3 className="font-display text-base font-bold text-[#fff5ee] mb-2">
                هل يتطلب شات السعودية في صُدفة تسجيل حساب أو رقم جوال؟
              </h3>
              <p className="text-sm text-[#cbbfe0] leading-relaxed m-0">
                لا، يمكنك بدء الدردشة السعودية العشوائية أو دخول غرفة السعودية مباشرة دون بريد
                إلكتروني أو رقم جوال أو تسجيل حساب.
              </p>
            </article>

            <article className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
              <h3 className="font-display text-base font-bold text-[#fff5ee] mb-2">
                ما الفرق بين الدردشة السعودية الفردية وغرفة السعودية العامة؟
              </h3>
              <p className="text-sm text-[#cbbfe0] leading-relaxed m-0">
                الدردشة السعودية الفردية تصلك بشخص واحد في محادثة ثنائية لا تُحفظ، بينما غرفة
                السعودية مساحة جماعية للحوار المفتوح مع الحاضرين.
              </p>
            </article>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-4 text-sm text-[#f7c588]">
            <SpaLink href="/random-chat" onNavigate={onNavigate} className="hover:underline">
              الدردشة العشوائية لكل الدول العربية
            </SpaLink>
            <SpaLink href="/rooms" onNavigate={onNavigate} className="hover:underline">
              استعراض جميع الغرف (٢٤ غرفة)
            </SpaLink>
            <SpaLink href="/privacy" onNavigate={onNavigate} className="hover:underline">
              الخصوصية والأمان
            </SpaLink>
          </div>
        </div>
      </section>
    </div>
  );
};

interface PrivacyPageProps {
  onOpenFeedback: () => void;
  onNavigate: (path: string) => void;
}

export const PrivacyPage: React.FC<PrivacyPageProps> = ({ onOpenFeedback, onNavigate }) => {
  return (
    <div className="pb-14">
      <Breadcrumb currentLabel="الخصوصية والأمان" onNavigate={onNavigate} />

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 space-y-6">
        <div className="sodfa-surface rounded-3xl border border-white/10 p-6 sm:p-10">
          <p className="text-xs sm:text-sm font-semibold text-[#f7c588] mb-2">
            الشفافية وحماية الخصوصية
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#fff5ee] leading-tight mb-4">
            الخصوصية والأمان وقواعد الاستخدام في صُدفة
          </h1>
          <p className="text-sm sm:text-base text-[#cbbfe0] leading-[1.9] max-w-3xl m-0">
            صُممت منصة صُدفة لتمنحك حواراً عربياً سريعاً دون جمع بيانات شخصية أو تتبع هويتك، مع
            الفصل التقني الكامل بين التعارف الفردي والغرف العامة وصندوق التواصل مع الإدارة.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <article className="sodfa-surface rounded-2xl border border-white/10 p-6">
            <Lock className="w-6 h-6 text-[#ec1d6e] mb-3" />
            <h2 className="font-display text-lg font-bold text-[#fff5ee] mb-2">
              دخول فوري بلا بيانات شخصية
            </h2>
            <p className="text-sm text-[#cbbfe0] leading-relaxed m-0">
              لا نطلب تسجيلاً أو اسماً حقيقياً أو بريداً إلكترونياً أو رقم هاتف لبدء المحادثات
              الفردية أو دخول الغرف العامة.
            </p>
          </article>

          <article className="sodfa-surface rounded-2xl border border-white/10 p-6">
            <ShieldCheck className="w-6 h-6 text-[#f7c588] mb-3" />
            <h2 className="font-display text-lg font-bold text-[#fff5ee] mb-2">
              لا حفظ لرسائل التعارف العشوائي
            </h2>
            <p className="text-sm text-[#cbbfe0] leading-relaxed m-0">
              رسائل التعارف العشوائي ١-على-١ تنتقل عبر الاتصال المباشر بين الطرفين ولا تُسجل في
              قواعد بيانات، بينما تحتفظ الغرف العامة بآخر ٦٠ رسالة فقط مؤقتاً لتسهيل متابعة الحوار.
            </p>
          </article>

          <article className="sodfa-surface rounded-2xl border border-white/10 p-6">
            <MessageSquareHeart className="w-6 h-6 text-[#c084fc] mb-3" />
            <h2 className="font-display text-lg font-bold text-[#fff5ee] mb-2">
              تواصل مجهول وآمن مع الإدارة
            </h2>
            <p className="text-sm text-[#cbbfe0] leading-relaxed mb-4">
              عند إرسال اقتراح أو شكوى لإدارة صُدفة، تُحفظ محادثتك مع الإدارة برمز جلسة مشفر دون
              حسابات، لتتمكن من استلام الرد لاحقاً.
            </p>
            <button
              type="button"
              onClick={onOpenFeedback}
              className="text-sm font-semibold text-[#f7c588] hover:underline cursor-pointer"
            >
              فتح نافذة اقتراحاتكم الآن
            </button>
          </article>
        </div>

        <div className="sodfa-surface rounded-3xl border border-white/10 p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#fff5ee]">
            أسئلة شائعة حول الخصوصية
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <h3 className="font-display text-base font-bold text-[#fff5ee] mb-1.5">
                هل تحفظ صُدفة رسائل التعارف العشوائي الفردي؟
              </h3>
              <p className="text-sm text-[#cbbfe0] leading-relaxed m-0">
                لا، تنتقل رسائل التعارف العشوائي ١-على-١ لحظياً عبر WebSocket وتنتهي مع انتهاء
                الجلسة.
              </p>
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#fff5ee] mb-1.5">
                كيف أتواصل مع إدارة صُدفة لإرسال ملاحظة أو شكوى؟
              </h3>
              <p className="text-sm text-[#cbbfe0] leading-relaxed m-0">
                استخدم زر «اقتراحاتكم – تواصل مع إدارة صُدفة» المتاح في الصفحة الرئيسية وأسفل كل
                صفحة عامة.
              </p>
            </div>
          </div>

          <div className="pt-3 flex flex-wrap gap-4 text-sm text-[#f7c588]">
            <SpaLink href="/" onNavigate={onNavigate} className="hover:underline">
              العودة إلى الرئيسية
            </SpaLink>
            <SpaLink href="/random-chat" onNavigate={onNavigate} className="hover:underline">
              الدردشة العشوائية
            </SpaLink>
            <SpaLink href="/rooms" onNavigate={onNavigate} className="hover:underline">
              غرف الدردشة
            </SpaLink>
            <SpaLink href="/saudi-chat" onNavigate={onNavigate} className="hover:underline">
              دردشة سعودية والخليج
            </SpaLink>
          </div>
        </div>
      </section>
    </div>
  );
};

export const NotFoundPage: React.FC<{ pathname: string; onNavigate: (path: string) => void }> = ({
  pathname,
  onNavigate,
}) => (
  <main className="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center">
    <div className="sodfa-surface rounded-3xl border border-white/10 p-8 sm:p-10">
      <p className="font-display text-5xl font-extrabold text-[#ec1d6e] mb-2">404</p>
      <h1 className="font-display text-2xl font-bold text-[#fff5ee] mb-3">
        الصفحة المطلوبة غير موجودة
      </h1>
      <p className="text-sm sm:text-base text-[#cbbfe0] mb-6">
        المسار <code dir="ltr" className="text-[#f7c588]">{pathname}</code> غير متوفر في منصة صُدفة.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <SpaLink
          href="/"
          onNavigate={onNavigate}
          className="min-h-[42px] px-6 py-2 rounded-xl sodfa-cta-gradient text-white text-sm font-bold inline-flex items-center"
        >
          العودة إلى الرئيسية
        </SpaLink>
        <SpaLink
          href="/rooms"
          onNavigate={onNavigate}
          className="min-h-[42px] px-5 py-2 rounded-xl border border-white/15 bg-white/[0.04] text-[#fff5ee] text-sm font-semibold inline-flex items-center"
        >
          غرف الدردشة
        </SpaLink>
      </div>
    </div>
  </main>
);
