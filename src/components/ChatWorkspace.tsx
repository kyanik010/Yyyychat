import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  LogOut,
  RefreshCw,
  SendHorizontal,
  UserRoundSearch,
  WifiOff,
} from "lucide-react";
import { formatServerCountryArabic } from "../data/arabCountries";
import type { UseChatSessionResult } from "../hooks/useChatSession";
import { MAX_MESSAGE_LENGTH } from "../services/twostrangersProtocol";
import type { ArabCountry } from "../types/chat";
import { ArabFlag } from "./ArabFlag";
import { SodfaLogo } from "./SodfaLogo";

interface ChatWorkspaceProps {
  session: UseChatSessionResult;
  selectedCountry: ArabCountry | null;
  onEndChat: () => void;
  onHome: () => void;
  onRequireVerify: () => void;
}

const SKIP_CONFIRM_TIMEOUT_MS = 3000;

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  session,
  selectedCountry,
  onEndChat,
  onHome,
  onRequireVerify,
}) => {
  const [draft, setDraft] = useState("");
  const [confirmSkip, setConfirmSkip] = useState(false);

  const skipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const peerDisplay = useMemo(
    () => formatServerCountryArabic(session.peerCountry),
    [session.peerCountry]
  );

  const clearSkipConfirm = () => {
    setConfirmSkip(false);
    if (skipTimerRef.current) {
      clearTimeout(skipTimerRef.current);
      skipTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (skipTimerRef.current) clearTimeout(skipTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (session.actionMode !== "skip") {
      clearSkipConfirm();
    }
  }, [session.actionMode]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [session.messages.length, session.peerTyping]);

  useEffect(() => {
    if (session.live) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [session.live]);

  const actionDisabled = session.actionMode === "idle";

  const handleMoveOn = () => {
    if (actionDisabled) return;
    if (session.actionMode === "skip" && !confirmSkip) {
      setConfirmSkip(true);
      if (skipTimerRef.current) clearTimeout(skipTimerRef.current);
      skipTimerRef.current = setTimeout(() => {
        setConfirmSkip(false);
        skipTimerRef.current = null;
      }, SKIP_CONFIRM_TIMEOUT_MS);
      return;
    }
    clearSkipConfirm();
    setDraft("");
    session.moveOn();
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.repeat || actionDisabled) return;
      event.preventDefault();
      handleMoveOn();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (session.sendMessage(draft)) {
      setDraft("");
      inputRef.current?.focus();
    }
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setDraft(value);
    session.notifyInput(value.trim().length > 0);
  };

  const handleRetry = () => {
    clearSkipConfirm();
    setDraft("");
    if (session.status === "busy") {
      session.moveOn();
      return;
    }
    onRequireVerify();
  };

  const statusMeta = useMemo(() => {
    switch (session.status) {
      case "connecting":
        return { label: "جاري الاتصال", tone: "text-[#e8c96b]" };
      case "waiting":
        return { label: "جاري البحث", tone: "text-[#e8c96b]" };
      case "matched":
        return { label: "متصل الآن", tone: "text-[#34d399]" };
      case "ended":
        return { label: "انتهت المحادثة", tone: "text-[#b4b8c5]" };
      case "busy":
        return { label: "لا يوجد متاح حالياً", tone: "text-[#fbbf24]" };
      case "closed":
        return { label: "انقطع الاتصال", tone: "text-[#fb7185]" };
      default:
        return { label: "جاهز", tone: "text-[#b4b8c5]" };
    }
  }, [session.status]);

  const showSearchScreen =
    session.status === "connecting" || session.status === "waiting";
  const showErrorScreen =
    session.status === "busy" || session.status === "closed";

  return (
    <div className="h-[100dvh] sodfa-backdrop flex flex-col overflow-hidden">
      {/* Chat Top Header */}
      <header className="shrink-0 border-b border-white/8 bg-[#090b10]/90 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onHome}
              className="cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]/70 shrink-0"
              aria-label="العودة إلى الرئيسية"
            >
              <SodfaLogo size="sm" />
            </button>

            <div className="h-5 w-px bg-white/10 hidden sm:block shrink-0" />

            <div className="flex flex-col min-w-0">
              <span className={`text-xs sm:text-sm font-semibold truncate ${statusMeta.tone}`}>
                {statusMeta.label}
              </span>
              {session.onlineCount !== null && (
                <span className="text-[11px] text-[#7c8294] tabular-nums truncate">
                  {session.onlineCount.toLocaleString("ar")} متصل الآن
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onEndChat}
            className="min-h-[40px] px-3.5 sm:px-4 py-2 rounded-xl border border-white/12 bg-white/[0.03] text-[#e6e1d5] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[#fb7185]/15 hover:border-[#fb7185]/40 hover:text-[#ffd5dc] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>إنهاء المحادثة</span>
          </button>
        </div>

        {/* Peer Country Sub-bar when matched */}
        {session.status === "matched" && (
          <div className="border-t border-white/6 bg-[#0d1018]/90 px-4 py-2">
            <div className="max-w-4xl mx-auto flex items-center justify-center gap-2.5 text-xs sm:text-sm">
              {peerDisplay.isKnown ? (
                <>
                  <ArabFlag
                    code={peerDisplay.code}
                    label={peerDisplay.nameAr}
                    className="w-6 h-4"
                  />
                  <span className="text-[#b4b8c5]">أنت الآن في محادثة مع شخص من</span>
                  <strong className="text-[#e8c96b] font-semibold">
                    {peerDisplay.nameAr}
                  </strong>
                </>
              ) : (
                <span className="text-[#b4b8c5]">
                  أنت الآن في محادثة مع شخص متصل · لم يرسل الخادم اسم الدولة
                </span>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Chat / State Stage */}
      <main className="relative flex-1 min-h-0 flex flex-col">
        {showSearchScreen ? (
          <div className="flex-1 flex items-center justify-center px-4 py-8">
            <div className="w-full max-w-md sodfa-glass rounded-3xl border border-white/10 p-7 sm:p-9 text-center shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
              <div className="relative w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                <span
                  className="absolute inset-0 rounded-full border border-[#d4af37]/40 animate-sodfa-ring"
                  aria-hidden="true"
                />
                <span
                  className="absolute inset-2 rounded-full border border-[#d4af37]/25 animate-sodfa-ring"
                  style={{ animationDelay: "0.7s" }}
                  aria-hidden="true"
                />
                <div className="relative w-16 h-16 rounded-2xl bg-[#161b28] border border-[#d4af37]/45 flex items-center justify-center shadow-lg">
                  <UserRoundSearch className="w-7 h-7 text-[#e8c96b]" />
                </div>
              </div>

              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#f5f2eb] mb-2">
                {session.status === "connecting"
                  ? "جاري الاتصال بالخادم..."
                  : "نبحث لك عن لقاء جديد..."}
              </h1>

              <p className="text-sm text-[#b4b8c5] leading-relaxed mb-5">
                {session.status === "connecting"
                  ? "يتم الآن تأسيس قناة الاتصال المباشرة عبر الخادم."
                  : "متصل بالخادم · ننتظر توفر طرف آخر للبدء."}
              </p>

              {selectedCountry && (
                <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-white/[0.04] border border-white/10 mb-6">
                  <ArabFlag
                    code={selectedCountry.code}
                    label={selectedCountry.nameAr}
                    className="w-6 h-4"
                  />
                  <span className="text-xs sm:text-sm text-[#e6e1d5]">
                    الدولة المختارة: <strong>{selectedCountry.nameAr}</strong>
                  </span>
                </div>
              )}

              <div>
                <button
                  type="button"
                  onClick={onEndChat}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl border border-white/12 bg-white/[0.03] text-sm font-medium text-[#b4b8c5] hover:text-[#f5f2eb] hover:border-white/25 transition-colors cursor-pointer"
                >
                  إلغاء البحث
                </button>
              </div>
            </div>
          </div>
        ) : showErrorScreen ? (
          <div className="flex-1 flex items-center justify-center px-4 py-8">
            <div className="w-full max-w-md sodfa-glass rounded-3xl border border-white/10 p-7 sm:p-9 text-center shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
              <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-[#fb7185]/12 border border-[#fb7185]/30 flex items-center justify-center">
                {session.status === "busy" ? (
                  <AlertTriangle className="w-7 h-7 text-[#fbbf24]" />
                ) : (
                  <WifiOff className="w-7 h-7 text-[#fb7185]" />
                )}
              </div>

              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#f5f2eb] mb-2">
                {session.status === "busy"
                  ? "لا يوجد شخص متاح حالياً"
                  : "انقطع الاتصال بالخادم"}
              </h1>

              <p className="text-sm text-[#b4b8c5] leading-relaxed mb-6">
                {session.hint}
              </p>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="flex-1 min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#e8c96b] to-[#d4af37] text-[#090b10] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer hover:brightness-105 transition-all"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>{session.status === "busy" ? "حاول مرة أخرى" : "إعادة الاتصال"}</span>
                </button>

                <button
                  type="button"
                  onClick={onHome}
                  className="flex-1 min-h-[46px] px-5 py-2.5 rounded-xl border border-white/12 bg-white/[0.03] text-[#f5f2eb] font-medium text-sm cursor-pointer hover:bg-white/[0.07] transition-colors"
                >
                  العودة للرئيسية
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Active Conversation Feed */
          <div
            className="flex-1 w-full max-w-4xl mx-auto overflow-y-auto overscroll-contain sodfa-scroll px-3 sm:px-6 py-4 flex flex-col gap-3"
            aria-live="polite"
          >
            <div className="self-center my-2 px-4 py-2 rounded-xl bg-white/[0.03] border border-white/8 text-xs text-[#9ca3b5] text-center">
              بدأت المحادثة الآن — قد تبدأ أجمل الحكايات بكلمة طيبة
            </div>

            {session.messages.map((msg) => {
              if (msg.kind === "end" || msg.kind === "system") {
                return (
                  <div
                    key={msg.id}
                    className="self-center my-3 px-4 py-2.5 rounded-2xl border border-[#d4af37]/25 bg-[#d4af37]/8 text-xs sm:text-sm text-[#e8c96b] text-center animate-sodfa-msg"
                  >
                    {msg.text}
                  </div>
                );
              }

              const isMe = msg.kind === "me";
              return (
                <div
                  key={msg.id}
                  className={`max-w-[84%] sm:max-w-[72%] flex flex-col gap-1 animate-sodfa-msg ${
                    isMe ? "self-start items-start" : "self-end items-end"
                  }`}
                >
                  <div
                    className={`px-4 py-2.5 rounded-2xl text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap break-words ${
                      isMe
                        ? "bg-gradient-to-br from-[#2a2212] to-[#1e180c] border border-[#d4af37]/40 text-[#f8f4ea] rounded-tr-sm"
                        : "bg-[#151a26] border border-white/10 text-[#eceff5] rounded-tl-sm"
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[11px] text-[#7c8294] px-1 tabular-nums">
                    {msg.timestamp}
                  </span>
                </div>
              );
            })}

            {session.status === "ended" && (
              <div className="self-center mt-3 mb-2 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleMoveOn}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#e8c96b] to-[#d4af37] text-[#090b10] font-bold text-sm inline-flex items-center gap-2 cursor-pointer hover:brightness-105 transition-all"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>ابحث عن شخص آخر</span>
                </button>
                <button
                  type="button"
                  onClick={onEndChat}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl border border-white/12 bg-white/[0.03] text-[#f5f2eb] font-medium text-sm cursor-pointer hover:bg-white/[0.07] transition-colors"
                >
                  إنهاء المحادثة
                </button>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}

        {/* Typing Indicator Bar */}
        {!showSearchScreen && !showErrorScreen && (
          <div
            className={`shrink-0 w-full max-w-4xl mx-auto px-4 sm:px-6 h-6 flex items-center text-xs text-[#e8c96b] transition-opacity duration-150 ${
              session.peerTyping ? "opacity-100" : "opacity-0"
            }`}
            aria-live="polite"
          >
            <span>الطرف الآخر يكتب</span>
            <span className="inline-flex items-center gap-0.5 mr-1.5" aria-hidden="true">
              <span className="animate-sodfa-dot font-bold">.</span>
              <span
                className="animate-sodfa-dot font-bold"
                style={{ animationDelay: "0.18s" }}
              >
                .
              </span>
              <span
                className="animate-sodfa-dot font-bold"
                style={{ animationDelay: "0.36s" }}
              >
                .
              </span>
            </span>
          </div>
        )}
      </main>

      {/* Bottom Composer */}
      {!showSearchScreen && !showErrorScreen && (
        <form
          onSubmit={handleSubmit}
          autoComplete="off"
          className="shrink-0 border-t border-white/8 bg-[#090b10]/95 backdrop-blur-md"
        >
          <div className="max-w-4xl mx-auto px-3 sm:px-6 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              disabled={actionDisabled}
              onClick={handleMoveOn}
              className={`min-h-[46px] px-3.5 sm:px-4 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-default ${
                session.actionMode === "skip" && confirmSkip
                  ? "bg-[#e8c96b] border-[#e8c96b] text-[#090b10]"
                  : "bg-white/[0.04] border-white/12 text-[#f5f2eb] hover:bg-white/[0.08] hover:border-[#d4af37]/40"
              }`}
              title="الانتقال إلى شخص آخر (Esc)"
            >
              <RefreshCw className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">
                {session.actionMode === "skip" && confirmSkip ? "تأكيد الانتقال؟" : "شخص آخر"}
              </span>
            </button>

            <input
              ref={inputRef}
              type="text"
              value={draft}
              maxLength={MAX_MESSAGE_LENGTH}
              disabled={!session.live}
              onChange={handleInputChange}
              onBlur={() => session.notifyBlur()}
              placeholder={
                session.live
                  ? "اكتب رسالتك هنا..."
                  : "انتهت المحادثة — اضغط على «شخص آخر» لبدء لقاء جديد"
              }
              className="flex-1 min-w-0 h-[46px] px-4 rounded-xl bg-[#131722] border border-white/12 text-sm sm:text-[15px] text-[#f5f2eb] placeholder-[#7c8294] focus:outline-none focus:border-[#d4af37] disabled:opacity-50 transition-colors"
            />

            <button
              type="submit"
              disabled={!session.live || draft.trim().length === 0}
              className="min-h-[46px] px-4 sm:px-6 rounded-xl bg-gradient-to-l from-[#e8c96b] to-[#d4af37] text-[#090b10] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer hover:brightness-105 active:scale-[0.98] transition-all shrink-0 disabled:opacity-40 disabled:cursor-default"
            >
              <span>إرسال</span>
              <SendHorizontal className="w-4 h-4 rotate-180" />
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
