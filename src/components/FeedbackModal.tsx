import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, SendHorizontal, X } from "lucide-react";
import type { FeedbackCategory, InboxMessage, InboxThread } from "../types/inbox";
import { SodfaLogo } from "./SodfaLogo";

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  onThreadEstablished: (unreadReplies: number) => void;
}

const CATEGORIES: { value: FeedbackCategory; label: string }[] = [
  { value: "suggestion", label: "اقتراح" },
  { value: "note", label: "ملاحظة" },
  { value: "complaint", label: "شكوى" },
];

function formatDateTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat("ar", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(ts));
  } catch {
    return "";
  }
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  onThreadEstablished,
}) => {
  const [category, setCategory] = useState<FeedbackCategory>("suggestion");
  const [draft, setDraft] = useState("");
  const [thread, setThread] = useState<InboxThread | null>(null);
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetch("/api/feedback/thread?markRead=1", {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    })
      .then(
        (res) =>
          res.json() as Promise<{
            ok?: boolean;
            hasThread?: boolean;
            thread?: InboxThread | null;
            messages?: InboxMessage[];
          }>
      )
      .then((data) => {
        if (controller.signal.aborted) return;
        if (data.ok) {
          const exists = Boolean(data.hasThread && data.thread);
          setThread(exists ? (data.thread ?? null) : null);
          setMessages(exists && Array.isArray(data.messages) ? data.messages : []);
          try {
            if (exists) {
              localStorage.setItem("sodfa_has_feedback_thread", "1");
            } else {
              localStorage.removeItem("sodfa_has_feedback_thread");
            }
          } catch {
            // Ignore storage errors
          }
          if (exists) {
            onThreadEstablished(0);
          }
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("تعذّر تحميل المحادثة حالياً.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [isOpen, onThreadEstablished]);

  useEffect(() => {
    if (isOpen) {
      feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, messages.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (clean.length < 2 || submitting) return;

    setSubmitting(true);
    setError(null);
    setConfirmation(null);

    try {
      const res = await fetch("/api/feedback/messages", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, message: clean }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        thread?: InboxThread;
        messages?: InboxMessage[];
      };
      if (!res.ok || !data.ok) {
        setError(data.message || "تعذّر إرسال الرسالة. حاول مجدداً.");
        return;
      }
      setThread(data.thread ?? null);
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      setDraft("");
      setConfirmation("تم إرسال رسالتك إلى إدارة صُدفة بنجاح. يمكنك متابعة الرد هنا.");
      onThreadEstablished(0);
    } catch {
      setError("حدث خطأ في الاتصال بالخادم.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-dialog-title"
    >
      <div className="w-full max-w-2xl max-h-[90dvh] sodfa-surface rounded-3xl border border-white/12 flex flex-col overflow-hidden shadow-2xl">
        {/* Header with official Sodfa logo */}
        <div className="shrink-0 px-5 sm:px-6 py-4 border-b border-white/10 flex items-center justify-between gap-3 bg-[#0e091b]/90">
          <div className="flex items-center gap-3 min-w-0">
            <SodfaLogo size="sm" showWordmark={false} />
            <div className="min-w-0">
              <h2
                id="feedback-dialog-title"
                className="font-display text-base sm:text-lg font-bold text-[#fff5ee] m-0 truncate"
              >
                تواصل مع إدارة صُدفة
              </h2>
              <p className="text-xs text-[#cbbfe0] m-0 truncate">
                اقتراحاتكم وملاحظاتكم تصل مباشرة إلى مدير المنصة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-10 h-10 rounded-xl border border-white/12 bg-white/[0.03] text-[#cbbfe0] hover:text-[#fff5ee] hover:border-white/25 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Conversation Thread History */}
        <div className="flex-1 min-h-[200px] overflow-y-auto sodfa-scroll px-5 sm:px-6 py-5 space-y-3">
          {loading ? (
            <p className="text-sm text-[#cbbfe0] text-center py-8">جاري تحميل المحادثة...</p>
          ) : messages.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-center space-y-2">
              <p className="text-sm font-semibold text-[#fff5ee] m-0">
                مرحباً بك في قناة التواصل المباشر مع إدارة صُدفة
              </p>
              <p className="text-xs sm:text-sm text-[#cbbfe0] leading-relaxed m-0">
                أرسل اقتراحك أو ملاحظتك أو شكواك هنا، وسيظهر رد الإدارة في هذه المحادثة نفسها
                مع إشعار فوري عند الرد دون الحاجة لإنشاء حساب.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.sender === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-1 max-w-[88%] ${
                    isUser ? "self-start items-start mr-0 ml-auto" : "self-end items-end ml-0 mr-auto"
                  }`}
                >
                  <span className="text-xs font-semibold text-[#f7c588] px-1">
                    {isUser ? "رسالتك" : "إدارة صُدفة"}
                  </span>
                  <div
                    className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                      isUser
                        ? "bg-gradient-to-br from-[#341236] to-[#231036] border border-[#ec1d6e]/40 text-[#fff5ee] rounded-tr-sm"
                        : "bg-[#1c1432] border border-[#f7c588]/35 text-[#fff5ee] rounded-tl-sm"
                    }`}
                  >
                    {msg.body}
                  </div>
                  <span className="text-[11px] text-[#8f82a8] px-1 tabular-nums">
                    {formatDateTime(msg.createdAt)}
                  </span>
                </div>
              );
            })
          )}
          <div ref={feedEndRef} />
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="shrink-0 border-t border-white/10 bg-[#0e091b]/95 p-4 sm:p-5 space-y-3"
        >
          {confirmation && (
            <div className="rounded-xl border border-[#34d399]/35 bg-[#34d399]/10 px-3.5 py-2.5 text-xs sm:text-sm text-[#a7f3d0] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#34d399]" />
              <span>{confirmation}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#fb7185]/40 bg-[#fb7185]/12 px-3.5 py-2.5 text-xs sm:text-sm text-[#ffd5dc]"
            >
              {error}
            </div>
          )}

          {!thread && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#cbbfe0] ml-1">نوع الرسالة:</span>
              {CATEGORIES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setCategory(item.value)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    category === item.value
                      ? "bg-[#ec1d6e] text-white"
                      : "bg-white/[0.04] border border-white/12 text-[#cbbfe0] hover:text-[#fff5ee]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
            <textarea
              rows={3}
              maxLength={2000}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={
                thread
                  ? "اكتب متابعتك أو ردك هنا..."
                  : "اكتب اقتراحك أو ملاحظتك أو شكواك هنا..."
              }
              className="flex-1 min-w-0 p-3.5 rounded-xl bg-[#171026] border border-white/14 text-sm text-[#fff5ee] placeholder-[#8f82a8] focus:outline-none focus:border-[#ec1d6e] resize-none"
            />
            <button
              type="submit"
              disabled={submitting || draft.trim().length < 2}
              className="min-h-[48px] px-6 py-3 rounded-xl sodfa-cta-gradient text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer hover:brightness-110 disabled:opacity-45 disabled:cursor-default whitespace-nowrap shrink-0"
            >
              <span>{submitting ? "جاري الإرسال..." : "إرسال"}</span>
              <SendHorizontal className="w-4 h-4 rotate-180" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
