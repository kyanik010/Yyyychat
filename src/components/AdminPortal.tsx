import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCheck,
  Home,
  Inbox,
  Lock,
  LogOut,
  Mail,
  MailOpen,
  RefreshCw,
  SendHorizontal,
} from "lucide-react";
import { SODFA_BRAND_NAME, SODFA_LOGO_URL } from "../config/brand";
import type { FeedbackCategory, InboxMessage, InboxThread } from "../types/inbox";
import { SodfaLogo } from "./SodfaLogo";

type ThreadFilter = "all" | "unread" | "open" | "replied";

function categoryLabel(cat: FeedbackCategory): string {
  if (cat === "note") return "ملاحظة";
  if (cat === "complaint") return "شكوى";
  return "اقتراح";
}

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

export const AdminPortal: React.FC = () => {
  const [checking, setChecking] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [threads, setThreads] = useState<InboxThread[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unrepliedCount, setUnrepliedCount] = useState(0);
  const [filter, setFilter] = useState<ThreadFilter>("all");
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [selectedThread, setSelectedThread] = useState<InboxThread | null>(null);
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [replyDraft, setReplyDraft] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [newAlertBanner, setNewAlertBanner] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const selectedIdRef = useRef<string | null>(null);

  useEffect(() => {
    selectedIdRef.current = selectedThreadId;
  }, [selectedThreadId]);

  const loadThreads = useCallback(async () => {
    setLoadingThreads(true);
    try {
      const res = await fetch("/api/admin/threads", {
        credentials: "include",
        cache: "no-store",
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        threads?: InboxThread[];
        unreadCount?: number;
        unrepliedCount?: number;
      };
      if (data.ok) {
        setThreads(Array.isArray(data.threads) ? data.threads : []);
        setUnreadCount(typeof data.unreadCount === "number" ? data.unreadCount : 0);
        setUnrepliedCount(typeof data.unrepliedCount === "number" ? data.unrepliedCount : 0);
      }
    } catch {
      setActionError("تعذّر تحميل صندوق الوارد.");
    } finally {
      setLoadingThreads(false);
    }
  }, []);

  const openThread = useCallback(async (threadId: string) => {
    setSelectedThreadId(threadId);
    setLoadingDetail(true);
    setActionError(null);
    setNewAlertBanner(false);
    try {
      const res = await fetch(`/api/admin/threads/${threadId}`, {
        credentials: "include",
        cache: "no-store",
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        thread?: InboxThread;
        messages?: InboxMessage[];
        unreadCount?: number;
        unrepliedCount?: number;
      };
      if (data.ok && data.thread) {
        setSelectedThread(data.thread);
        setMessages(Array.isArray(data.messages) ? data.messages : []);
        if (typeof data.unreadCount === "number") setUnreadCount(data.unreadCount);
        if (typeof data.unrepliedCount === "number") setUnrepliedCount(data.unrepliedCount);
        setThreads((prev) =>
          prev.map((t) => (t.id === data.thread!.id ? data.thread! : t))
        );
      }
    } catch {
      setActionError("تعذّر فتح المحادثة.");
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/session", { credentials: "include", cache: "no-store" })
      .then((res) => res.json() as Promise<{ configured?: boolean; authenticated?: boolean }>)
      .then((data) => {
        if (cancelled) return;
        setConfigured(Boolean(data.configured));
        setAuthenticated(Boolean(data.authenticated));
      })
      .catch(() => {
        if (!cancelled) setLoginError("تعذّر الاتصال بالخادم.");
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!authenticated) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    void loadThreads();

    const wsUrl = new URL("/ws/inbox/admin", window.location.origin);
    wsUrl.protocol = wsUrl.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(wsUrl.toString());
    wsRef.current = ws;

    const pingTimer = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ t: "ping" }));
      }
    }, 25_000);

    ws.onmessage = (ev) => {
      if (typeof ev.data !== "string") return;
      try {
        const payload = JSON.parse(ev.data) as {
          t?: string;
          unreadCount?: number;
          unrepliedCount?: number;
          thread?: InboxThread;
          message?: InboxMessage;
        };
        if (typeof payload.unreadCount === "number") setUnreadCount(payload.unreadCount);
        if (typeof payload.unrepliedCount === "number") setUnrepliedCount(payload.unrepliedCount);

        if (payload.t === "admin:new_message" && payload.thread) {
          const incomingThread = payload.thread;
          setNewAlertBanner(true);
          setThreads((prev) => {
            const without = prev.filter((t) => t.id !== incomingThread.id);
            return [incomingThread, ...without];
          });
          if (selectedIdRef.current === incomingThread.id && payload.message) {
            setSelectedThread(incomingThread);
            setMessages((prev) =>
              prev.some((m) => m.id === payload.message!.id)
                ? prev
                : [...prev, payload.message!]
            );
          }
        }
      } catch {
        // Ignore invalid JSON frames
      }
    };

    return () => {
      clearInterval(pingTimer);
      ws.close();
      wsRef.current = null;
    };
  }, [authenticated, loadThreads]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || loggingIn) return;
    setLoggingIn(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        if (data.error === "admin_not_configured") setConfigured(false);
        setLoginError(data.message || "فشل تسجيل الدخول.");
        return;
      }
      setPassword("");
      setAuthenticated(true);
    } catch {
      setLoginError("تعذّر الاتصال بالخادم.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST", credentials: "include" }).catch(() => {});
    setAuthenticated(false);
    setThreads([]);
    setSelectedThread(null);
    setSelectedThreadId(null);
    setMessages([]);
  };

  const handleToggleUnread = async (thread: InboxThread) => {
    const nextUnread = !thread.unreadByAdmin;
    try {
      const res = await fetch(`/api/admin/threads/${thread.id}/read`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unread: nextUnread }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        thread?: InboxThread;
        unreadCount?: number;
        unrepliedCount?: number;
      };
      if (data.ok && data.thread) {
        setThreads((prev) => prev.map((t) => (t.id === data.thread!.id ? data.thread! : t)));
        if (selectedThread?.id === data.thread.id) setSelectedThread(data.thread);
        if (typeof data.unreadCount === "number") setUnreadCount(data.unreadCount);
        if (typeof data.unrepliedCount === "number") setUnrepliedCount(data.unrepliedCount);
      }
    } catch {
      setActionError("تعذّر تحديث حالة القراءة.");
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThread || !replyDraft.trim() || sendingReply) return;
    setSendingReply(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/threads/${selectedThread.id}/reply`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: replyDraft.trim() }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        thread?: InboxThread;
        messages?: InboxMessage[];
        unreadCount?: number;
        unrepliedCount?: number;
      };
      if (!res.ok || !data.ok) {
        setActionError(data.message || "تعذّر إرسال الرد.");
        return;
      }
      setReplyDraft("");
      if (data.thread) {
        setSelectedThread(data.thread);
        setThreads((prev) => {
          const others = prev.filter((t) => t.id !== data.thread!.id);
          return [data.thread!, ...others];
        });
      }
      if (Array.isArray(data.messages)) setMessages(data.messages);
      if (typeof data.unreadCount === "number") setUnreadCount(data.unreadCount);
      if (typeof data.unrepliedCount === "number") setUnrepliedCount(data.unrepliedCount);
    } catch {
      setActionError("حدث خطأ أثناء إرسال الرد.");
    } finally {
      setSendingReply(false);
    }
  };

  const filteredThreads = useMemo(() => {
    return threads.filter((t) => {
      if (filter === "unread") return t.unreadByAdmin;
      if (filter === "open") return t.status !== "replied";
      if (filter === "replied") return t.status === "replied";
      return true;
    });
  }, [threads, filter]);

  if (checking) {
    return (
      <div className="min-h-[100dvh] sodfa-backdrop flex items-center justify-center px-4">
        <p className="text-sm text-[#cbbfe0]">جاري التحقق من الجلسة الإدارية...</p>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-[100dvh] sodfa-backdrop flex flex-col">
        <header className="border-b border-white/10 bg-[#0b0714]/90 backdrop-blur-md">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <SodfaLogo size="sm" />
            <a
              href="/"
              className="min-h-[40px] px-4 py-2 rounded-xl border border-white/12 bg-white/[0.03] text-sm text-[#cbbfe0] hover:text-[#fff5ee] inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Home className="w-4 h-4" />
              <span>العودة للمنصة</span>
            </a>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-10">
          <div className="w-full max-w-md sodfa-surface rounded-3xl border border-white/10 p-6 sm:p-8 text-center">
            <img
              src={SODFA_LOGO_URL}
              alt={SODFA_BRAND_NAME}
              className="w-24 h-24 mx-auto mb-4 aspect-square object-contain bg-transparent"
            />
            <h1 className="font-display text-2xl font-bold text-[#fff5ee] mb-1.5">
              لوحة إدارة صُدفة
            </h1>
            <p className="text-sm text-[#cbbfe0] mb-6">
              صندوق وارد خاص بمدير المنصة فقط لمتابعة الاقتراحات والرد عليها.
            </p>

            {!configured ? (
              <div className="rounded-2xl border border-[#f7c588]/35 bg-[#f7c588]/10 p-4 text-right space-y-2 text-xs sm:text-sm text-[#ffe7c8]">
                <p className="font-bold m-0 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#f7c588]" />
                  <span>يلزم ضبط كلمة مرور المدير أولاً</span>
                </p>
                <p className="leading-relaxed m-0 text-[#cbbfe0]">
                  لحماية الصندوق، لم يتم تضمين أي كلمة مرور في الكود. اضبط السر{" "}
                  <code className="text-[#fff5ee] font-mono">ADMIN_PASSWORD</code> عبر
                  Cloudflare Secrets أو في ملف <code className="text-[#fff5ee] font-mono">.dev.vars</code> محلياً.
                </p>
              </div>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4 text-right">
                <div>
                  <label
                    htmlFor="admin-password-input"
                    className="block text-xs font-semibold text-[#cbbfe0] mb-1.5"
                  >
                    كلمة مرور المدير
                  </label>
                  <input
                    id="admin-password-input"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="أدخل كلمة مرور الإدارة"
                    className="w-full h-12 px-4 rounded-xl bg-[#0e091b] border border-white/14 text-sm text-[#fff5ee] placeholder-[#8f82a8] focus:outline-none focus:border-[#ec1d6e]"
                  />
                </div>

                {loginError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#fb7185]/40 bg-[#fb7185]/12 px-3.5 py-2.5 text-xs sm:text-sm text-[#ffd5dc] flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#fb7185]" />
                    <span>{loginError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loggingIn || !password}
                  className="w-full min-h-[48px] px-6 py-3 rounded-xl sodfa-cta-gradient text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer hover:brightness-110 disabled:opacity-45 disabled:cursor-default"
                >
                  <Lock className="w-4 h-4" />
                  <span>{loggingIn ? "جاري التحقق..." : "دخول إلى صندوق الإدارة"}</span>
                </button>
              </form>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] sodfa-backdrop flex flex-col overflow-hidden">
      {/* Admin Top Header */}
      <header className="shrink-0 border-b border-white/10 bg-[#0b0714]/92 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <SodfaLogo size="sm" />
            <span className="text-xs sm:text-sm text-[#f7c588] font-semibold truncate">
              / صندوق وارد المدير
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="hidden sm:inline-block text-xs text-[#cbbfe0] tabular-nums">
              غير مقروءة: <strong className="text-[#f7c588]">{unreadCount.toLocaleString("ar")}</strong>
              {" · "}
              بانتظار الرد: <strong className="text-[#fff5ee]">{unrepliedCount.toLocaleString("ar")}</strong>
            </span>

            <button
              type="button"
              onClick={() => void loadThreads()}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-white/12 bg-white/[0.03] text-xs sm:text-sm text-[#cbbfe0] hover:text-[#fff5ee] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-4 h-4 ${loadingThreads ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">تحديث</span>
            </button>

            <a
              href="/"
              className="min-h-[40px] px-3 py-2 rounded-xl border border-white/12 bg-white/[0.03] text-xs sm:text-sm text-[#cbbfe0] hover:text-[#fff5ee] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">المنصة</span>
            </a>

            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#fb7185]/35 bg-[#fb7185]/10 text-xs sm:text-sm font-semibold text-[#ffd5dc] hover:bg-[#fb7185]/20 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      {newAlertBanner && (
        <div className="shrink-0 bg-[#ec1d6e]/16 border-b border-[#ec1d6e]/35 px-4 py-2 text-center text-xs sm:text-sm text-[#fff5ee]">
          وصلت رسالة جديدة في صندوق الوارد الآن.
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 max-w-7xl w-full mx-auto grid grid-cols-1 md:grid-cols-12">
        {/* Threads Sidebar */}
        <aside className="md:col-span-5 lg:col-span-4 border-b md:border-b-0 md:border-l border-white/10 flex flex-col min-h-0 bg-[#0e091b]/70">
          <div className="p-3 border-b border-white/10 flex items-center gap-1 overflow-x-auto">
            {(
              [
                { id: "all", label: `الكل (${threads.length})` },
                { id: "unread", label: `جديدة (${unreadCount})` },
                { id: "open", label: `بانتظار الرد (${unrepliedCount})` },
                { id: "replied", label: "تم الرد" },
              ] as { id: ThreadFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  filter === tab.id
                    ? "bg-[#ec1d6e] text-white"
                    : "text-[#cbbfe0] hover:text-[#fff5ee] hover:bg-white/[0.04]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto sodfa-scroll divide-y divide-white/8">
            {filteredThreads.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#8f82a8]">
                <Inbox className="w-8 h-8 mx-auto mb-2 opacity-60" />
                <p className="m-0">لا توجد رسائل في هذا التصنيف.</p>
              </div>
            ) : (
              filteredThreads.map((t) => {
                const isSelected = selectedThreadId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => void openThread(t.id)}
                    className={`w-full text-right p-4 transition-colors cursor-pointer flex flex-col gap-1.5 ${
                      isSelected
                        ? "bg-[#ec1d6e]/14"
                        : t.unreadByAdmin
                        ? "bg-white/[0.03] hover:bg-white/[0.06]"
                        : "hover:bg-white/[0.03]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#f7c588]">
                        {categoryLabel(t.category)}
                        {t.unreadByAdmin ? " · جديد" : ""}
                      </span>
                      <span className="text-[#8f82a8] tabular-nums">
                        {formatDateTime(t.updatedAt)}
                      </span>
                    </div>
                    <p
                      className={`text-sm truncate m-0 ${
                        t.unreadByAdmin ? "font-bold text-[#fff5ee]" : "text-[#cbbfe0]"
                      }`}
                    >
                      {t.lastMessagePreview}
                    </p>
                    <div className="text-[11px] text-[#8f82a8] flex items-center gap-2">
                      <span>{t.status === "replied" ? "تم الرد" : "بانتظار الرد"}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{t.id.slice(0, 8)}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Thread Detail & Reply Pane */}
        <main className="md:col-span-7 lg:col-span-8 flex flex-col min-h-0">
          {!selectedThread ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[#cbbfe0]">
              <Inbox className="w-10 h-10 mb-3 text-[#ec1d6e]" />
              <p className="text-base font-semibold text-[#fff5ee] mb-1">
                اختر رسالة من القائمة لعرض تفاصيلها
              </p>
              <p className="text-sm text-[#8f82a8] m-0">
                يمكنك قراءة المحادثة كاملة والرد مباشرة على المستخدم داخل المنصة.
              </p>
            </div>
          ) : (
            <>
              <div className="shrink-0 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#140e24]/80 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#f7c588] font-semibold">
                    <span>{categoryLabel(selectedThread.category)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {selectedThread.status === "replied" ? "تم الرد" : "بانتظار الرد"}
                    </span>
                  </div>
                  <p className="text-xs text-[#8f82a8] m-0 mt-0.5 tabular-nums">
                    بدأت في {formatDateTime(selectedThread.createdAt)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleToggleUnread(selectedThread)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-white/14 bg-white/[0.04] text-xs font-semibold text-[#fff5ee] hover:border-[#ec1d6e]/50 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {selectedThread.unreadByAdmin ? (
                    <>
                      <MailOpen className="w-4 h-4 text-[#34d399]" />
                      <span>تمييز كمقروءة</span>
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4 text-[#f7c588]" />
                      <span>تمييز كغير مقروءة</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto sodfa-scroll px-4 sm:px-6 py-4 space-y-3">
                {loadingDetail ? (
                  <p className="text-sm text-[#cbbfe0] text-center py-6">جاري التحميل...</p>
                ) : (
                  messages.map((msg) => {
                    const isAdmin = msg.sender === "admin";
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col gap-1 max-w-[88%] sm:max-w-[78%] ${
                          isAdmin ? "self-start items-start mr-0 ml-auto" : "self-end items-end ml-0 mr-auto"
                        }`}
                      >
                        <span className="text-xs font-semibold text-[#f7c588] px-1 inline-flex items-center gap-1">
                          {isAdmin ? (
                            <>
                              <CheckCheck className="w-3.5 h-3.5 text-[#34d399]" />
                              <span>ردك (المدير)</span>
                            </>
                          ) : (
                            <span>المستخدم</span>
                          )}
                        </span>
                        <div
                          className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                            isAdmin
                              ? "bg-gradient-to-br from-[#341236] to-[#231036] border border-[#ec1d6e]/40 text-[#fff5ee] rounded-tr-sm"
                              : "bg-[#19122b] border border-white/12 text-[#fff5ee] rounded-tl-sm"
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
              </div>

              <form
                onSubmit={handleSendReply}
                className="shrink-0 border-t border-white/10 bg-[#0e091b]/95 p-3 sm:p-4 space-y-2"
              >
                {actionError && (
                  <p className="text-xs text-[#ffd5dc] m-0">{actionError}</p>
                )}
                <div className="flex items-end gap-2.5">
                  <textarea
                    rows={2}
                    maxLength={2000}
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    placeholder="اكتب ردك للمستخدم هنا..."
                    className="flex-1 min-w-0 p-3 rounded-xl bg-[#171026] border border-white/14 text-sm text-[#fff5ee] placeholder-[#8f82a8] focus:outline-none focus:border-[#ec1d6e] resize-none"
                  />
                  <button
                    type="submit"
                    disabled={sendingReply || !replyDraft.trim()}
                    className="min-h-[48px] px-5 py-3 rounded-xl sodfa-cta-gradient text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer hover:brightness-110 disabled:opacity-45 disabled:cursor-default whitespace-nowrap shrink-0"
                  >
                    <span>{sendingReply ? "جاري الإرسال..." : "إرسال الرد"}</span>
                    <SendHorizontal className="w-4 h-4 rotate-180" />
                  </button>
                </div>
              </form>
            </>
          )}
        </main>
      </div>
    </div>
  );
};
