import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  Check,
  Edit3,
  LogOut,
  SendHorizontal,
  Users,
} from "lucide-react";
import type { UseRoomSessionResult } from "../hooks/useRoomSession";
import { ArabFlag } from "./ArabFlag";
import { SodfaLogo } from "./SodfaLogo";

interface RoomChatWorkspaceProps {
  session: UseRoomSessionResult;
  onLeave: () => void;
}

function formatTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat("ar", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(ts));
  } catch {
    return "";
  }
}

export const RoomChatWorkspace: React.FC<RoomChatWorkspaceProps> = ({ session, onLeave }) => {
  const [draft, setDraft] = useState("");
  const [editingNick, setEditingNick] = useState(false);
  const [nickInput, setNickInput] = useState(session.selfNick);
  const [showJumpToBottom, setShowJumpToBottom] = useState(false);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const stickToBottomRef = useRef(true);

  useEffect(() => {
    setNickInput(session.selfNick);
  }, [session.selfNick]);

  useEffect(() => {
    if (session.status === "connected") {
      inputRef.current?.focus();
    }
  }, [session.status]);

  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    if (stickToBottomRef.current) {
      el.scrollTop = el.scrollHeight;
      setShowJumpToBottom(false);
    } else if (session.items.length > 0) {
      setShowJumpToBottom(true);
    }
  }, [session.items.length]);

  const handleScroll = () => {
    const el = feedRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 80;
    stickToBottomRef.current = nearBottom;
    if (nearBottom) setShowJumpToBottom(false);
  };

  const scrollToBottom = () => {
    const el = feedRef.current;
    if (!el) return;
    stickToBottomRef.current = true;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    setShowJumpToBottom(false);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    stickToBottomRef.current = true;
    if (session.sendMessage(draft)) {
      setDraft("");
      inputRef.current?.focus();
    }
  };

  const handleSaveNick = (e: React.FormEvent) => {
    e.preventDefault();
    session.updateNickname(nickInput);
    setEditingNick(false);
  };

  const room = session.room;
  if (!room) return null;

  const statusLabel =
    session.status === "connected"
      ? "متصل"
      : session.status === "reconnecting"
      ? "جاري إعادة الاتصال..."
      : session.status === "connecting"
      ? "جاري الدخول..."
      : "مغلق";

  return (
    <div className="h-[100dvh] sodfa-backdrop flex flex-col overflow-hidden">
      {/* Room Header with official Sodfa logo */}
      <header className="shrink-0 border-b border-white/10 bg-[#0b0714]/92 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onLeave}
              className="cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec1d6e] shrink-0"
              aria-label="العودة إلى الرئيسية"
            >
              <SodfaLogo size="sm" showWordmark={false} />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                {room.countryCode && (
                  <ArabFlag code={room.countryCode} label={room.nameAr} className="w-5 h-3.5 shrink-0" />
                )}
                <h1 className="font-display text-sm sm:text-base font-bold text-[#fff5ee] truncate m-0">
                  {room.nameAr}
                </h1>
              </div>
              <div className="flex items-center gap-2 text-[11px] sm:text-xs text-[#cbbfe0] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#f7c588]" />
                  <span>{session.onlineCount.toLocaleString("ar")} موجود</span>
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    session.status === "connected"
                      ? "text-[#34d399]"
                      : session.status === "reconnecting"
                      ? "text-[#f7c588]"
                      : "text-[#cbbfe0]"
                  }
                >
                  {statusLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setEditingNick((prev) => !prev)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-white/12 bg-white/[0.03] text-xs sm:text-sm text-[#cbbfe0] hover:text-[#fff5ee] hover:border-white/25 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#f7c588]" />
              <span className="max-w-[90px] sm:max-w-[130px] truncate">{session.selfNick}</span>
            </button>

            <button
              type="button"
              onClick={onLeave}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-white/14 bg-white/[0.04] text-[#fff5ee] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[#fb7185]/15 hover:border-[#fb7185]/45 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span>مغادرة</span>
            </button>
          </div>
        </div>

        {editingNick && (
          <form
            onSubmit={handleSaveNick}
            className="border-t border-white/10 bg-[#140e24] px-3 sm:px-6 py-2.5"
          >
            <div className="max-w-5xl mx-auto flex items-center gap-2">
              <input
                type="text"
                maxLength={24}
                value={nickInput}
                onChange={(e) => setNickInput(e.target.value)}
                placeholder="اكتب لقبك داخل الغرفة..."
                className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[#0b0714] border border-white/14 text-sm text-[#fff5ee] focus:outline-none focus:border-[#ec1d6e]"
              />
              <button
                type="submit"
                className="min-h-[40px] px-4 rounded-xl sodfa-cta-gradient text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                <span>حفظ اللقب</span>
              </button>
            </div>
          </form>
        )}
      </header>

      {/* Main Message Feed */}
      <main className="relative flex-1 min-h-0 flex flex-col">
        {session.errorHint && (
          <div
            role="alert"
            className="mx-auto mt-3 px-4 py-2.5 rounded-xl bg-[#fb7185]/14 border border-[#fb7185]/40 text-xs sm:text-sm text-[#ffd6de] inline-flex items-center gap-2 max-w-[92%]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-[#fb7185]" />
            <span>{session.errorHint}</span>
          </div>
        )}

        <div
          ref={feedRef}
          onScroll={handleScroll}
          className="flex-1 w-full max-w-5xl mx-auto overflow-y-auto overscroll-contain sodfa-scroll px-3 sm:px-6 py-4 flex flex-col gap-3"
          aria-live="polite"
        >
          <div className="self-center my-1 px-4 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#cbbfe0] text-center max-w-lg">
            مرحباً بك في {room.nameAr} — التزم بالاحترام المتبادل ليظل الحوار ممتعاً للجميع.
          </div>

          {session.items.map((item) => {
            if (item.kind === "notice") {
              return (
                <div
                  key={item.id}
                  className="self-center text-xs text-[#8f82a8] py-1 text-center"
                >
                  {item.text} · <span className="tabular-nums">{formatTime(item.timestamp)}</span>
                </div>
              );
            }

            const isMe = item.senderId === session.selfId;
            return (
              <div
                key={item.id}
                className={`max-w-[85%] sm:max-w-[70%] flex flex-col gap-1 animate-sodfa-msg ${
                  isMe ? "self-start items-start" : "self-end items-end"
                }`}
              >
                <div className="flex items-center gap-2 px-1 text-xs">
                  <span className={isMe ? "font-bold text-[#f7c588]" : "font-semibold text-[#cbbfe0]"}>
                    {isMe ? `${item.senderNick || session.selfNick} (أنت)` : item.senderNick}
                  </span>
                </div>
                <div
                  className={`px-4 py-2.5 rounded-2xl text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap break-words ${
                    isMe
                      ? "bg-gradient-to-br from-[#341236] to-[#231036] border border-[#ec1d6e]/40 text-[#fff5ee] rounded-tr-sm"
                      : "bg-[#19122b] border border-white/10 text-[#f3edf8] rounded-tl-sm"
                  }`}
                >
                  {item.text}
                </div>
                <span className="text-[11px] text-[#8f82a8] px-1 tabular-nums">
                  {formatTime(item.timestamp)}
                </span>
              </div>
            );
          })}
        </div>

        {showJumpToBottom && (
          <button
            type="button"
            onClick={scrollToBottom}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 min-h-[38px] px-4 py-1.5 rounded-xl bg-[#ec1d6e] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
            <span>رسائل جديدة</span>
          </button>
        )}
      </main>

      {/* Mobile-friendly Composer */}
      <form
        onSubmit={handleSend}
        autoComplete="off"
        className="shrink-0 border-t border-white/10 bg-[#0b0714]/95 backdrop-blur-md"
      >
        <div className="max-w-5xl mx-auto px-3 sm:px-6 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] flex items-center gap-2 sm:gap-3">
          <input
            ref={inputRef}
            type="text"
            value={draft}
            maxLength={500}
            disabled={session.status !== "connected"}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              session.status === "connected"
                ? `اكتب رسالة في ${room.nameAr}...`
                : "جاري الاتصال بالغرفة..."
            }
            className="flex-1 min-w-0 h-[46px] px-4 rounded-xl bg-[#171026] border border-white/14 text-sm sm:text-[15px] text-[#fff5ee] placeholder-[#8f82a8] focus:outline-none focus:border-[#ec1d6e] disabled:opacity-50 transition-colors"
          />
          <button
            type="submit"
            disabled={session.status !== "connected" || draft.trim().length === 0}
            className="min-h-[46px] px-4 sm:px-6 rounded-xl sodfa-cta-gradient text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer hover:brightness-110 active:scale-[0.98] transition-all shrink-0 disabled:opacity-40 disabled:cursor-default whitespace-nowrap"
          >
            <span>إرسال</span>
            <SendHorizontal className="w-4 h-4 rotate-180" />
          </button>
        </div>
      </form>
    </div>
  );
};
