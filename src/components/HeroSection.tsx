import React from "react";
import { ArrowDownLeft, MessageSquareHeart, MessagesSquare } from "lucide-react";
import {
  SODFA_BRAND_NAME,
  SODFA_LOGO_PNG_384,
  SODFA_LOGO_WEBP_384,
  SODFA_TAGLINE,
} from "../config/brand";

interface HeroSectionProps {
  onStartClick: () => void;
  onRoomsClick: () => void;
  onOpenFeedback: () => void;
  onlineCount: number | null;
  totalRoomUsers: number;
  unreadReplies: number;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onStartClick,
  onRoomsClick,
  onOpenFeedback,
  onlineCount,
  totalRoomUsers,
  unreadReplies,
}) => {
  return (
    <section
      id="top"
      className="relative pt-10 pb-12 sm:pt-16 sm:pb-16 px-4 sm:px-6 overflow-hidden"
    >
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Main Editorial Proposition */}
        <div className="lg:col-span-7 text-center lg:text-right">
          <p className="text-xs sm:text-sm font-semibold text-[#f7c588] mb-3">
            {SODFA_BRAND_NAME} · {SODFA_TAGLINE}
          </p>

          <h1
            className="font-display font-extrabold text-[#fff5ee] leading-[1.2] text-balance mb-5"
            style={{ fontSize: "clamp(2.15rem, 4.1vw, 3.55rem)" }}
          >
            لقاء جديد.. وحكاية قد تبدأ صدفة
          </h1>

          <p className="max-w-2xl mx-auto lg:mx-0 text-base sm:text-lg text-[#cbbfe0] leading-[1.8] mb-7">
            تواصل فوراً عبر محادثات نصية عشوائية حسب الدولة أو انضم إلى غرف الدردشة العربية
            المباشرة — بدون تسجيل حساب أو حفظ لأي سجل.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 mb-7">
            <button
              type="button"
              onClick={onStartClick}
              className="w-full sm:w-auto min-h-[50px] px-8 py-3 rounded-xl sodfa-cta-gradient text-white font-bold text-base inline-flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-[0_12px_30px_rgba(236,29,110,0.3)]"
            >
              <span>ابدأ التعارف</span>
              <ArrowDownLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onRoomsClick}
              className="w-full sm:w-auto min-h-[50px] px-7 py-3 rounded-xl border border-white/15 bg-white/[0.04] text-[#fff5ee] font-semibold text-base inline-flex items-center justify-center gap-2 hover:bg-white/[0.08] hover:border-[#ec1d6e]/45 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <MessagesSquare className="w-4 h-4 text-[#f7c588]" />
              <span>غرف الدردشة</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-3 gap-y-2 text-xs sm:text-sm text-[#8f82a8]">
            <span>دون تسجيل أو حسابات</span>
            <span aria-hidden="true">·</span>
            <span>محادثات فورية لا تُحفظ</span>
            {onlineCount !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#f7c588] tabular-nums">
                  {onlineCount.toLocaleString("ar")} في التعارف الآن
                </span>
              </>
            )}
            {totalRoomUsers > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#cbbfe0] tabular-nums">
                  {totalRoomUsers.toLocaleString("ar")} في الغرف العامة
                </span>
              </>
            )}
          </div>
        </div>

        {/* Official Logo Visual Anchor + Prominent Direct Feedback Entry */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="w-full max-w-md sodfa-surface rounded-3xl border border-white/10 p-6 sm:p-8 flex flex-col items-center text-center">
            <picture>
              <source type="image/webp" srcSet={SODFA_LOGO_WEBP_384} />
              <img
                src={SODFA_LOGO_PNG_384}
                alt="شعار منصة صُدفة للدردشة العربية العشوائية"
                width={192}
                height={192}
                fetchPriority="high"
                decoding="sync"
                className="w-40 h-40 sm:w-48 sm:h-48 aspect-square object-contain bg-transparent mb-4"
              />
            </picture>

            <p className="text-sm text-[#cbbfe0] leading-relaxed mb-5 max-w-xs">
              منصة عربية تجمع بين التعارف العشوائي الفردي وغرف الدردشة العامة في مكان واحد.
            </p>

            <button
              type="button"
              onClick={onOpenFeedback}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl border border-[#ec1d6e]/40 bg-[#ec1d6e]/10 text-[#fff5ee] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#ec1d6e]/20 hover:border-[#ec1d6e]/65 transition-colors cursor-pointer"
            >
              <MessageSquareHeart className="w-4 h-4 text-[#ec1d6e] shrink-0" />
              <span className="truncate">اقتراحاتكم – تواصل مع إدارة صُدفة</span>
              {unreadReplies > 0 && (
                <span className="text-xs font-bold text-[#f7c588] tabular-nums shrink-0">
                  ({unreadReplies} جديد)
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
