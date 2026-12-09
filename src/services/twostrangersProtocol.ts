import type { ServerCountry } from "../types/chat";

export const TURNSTILE_ACTION = "start_chat";
export const TURNSTILE_SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=__onTwoStrangersTurnstileLoad&render=explicit";

export const TYPING_IDLE_MS = 1400;
export const TYPING_THROTTLE_MS = 1500;
export const PEER_TYPING_HIDE_MS = 2600;
export const MAX_MESSAGES = 400;
export const MAX_MESSAGE_LENGTH = 1000;

export interface TurnstileInstance {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      action?: string;
      theme?: "light" | "dark" | "auto";
      language?: string;
      callback?: (token: string) => void;
      "error-callback"?: () => void;
      "expired-callback"?: () => void;
      "timeout-callback"?: () => void;
    }
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileInstance;
    __onTwoStrangersTurnstileLoad?: () => void;
  }
}

let turnstileLoaderPromise: Promise<TurnstileInstance> | null = null;

export async function getTurnstileSiteKey(): Promise<string> {
  const response = await fetch("/api/config", { cache: "no-store" });
  if (!response.ok) throw new Error("تعذّر تحميل إعدادات الحماية.");
  const data = await response.json() as { turnstileSiteKey?: unknown };
  if (typeof data.turnstileSiteKey !== "string" || !data.turnstileSiteKey) {
    throw new Error("لم يتم إعداد مفتاح الحماية في الخادم بعد.");
  }
  return data.turnstileSiteKey;
}

export function loadTurnstileWidget(): Promise<TurnstileInstance> {
  if (typeof window !== "undefined" && window.turnstile) {
    return Promise.resolve(window.turnstile);
  }
  if (turnstileLoaderPromise) return turnstileLoaderPromise;

  turnstileLoaderPromise = new Promise<TurnstileInstance>((resolve, reject) => {
    window.__onTwoStrangersTurnstileLoad = () => {
      delete window.__onTwoStrangersTurnstileLoad;
      if (window.turnstile) resolve(window.turnstile);
      else {
        turnstileLoaderPromise = null;
        reject(new Error("تعذّر تهيئة أداة التحقق الأمني."));
      }
    };

    const existing = document.querySelector('script[data-sodfa-turnstile="true"]');
    if (existing) existing.remove();

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.dataset.sodfaTurnstile = "true";
    script.onerror = () => {
      delete window.__onTwoStrangersTurnstileLoad;
      turnstileLoaderPromise = null;
      reject(new Error("تعذّر تحميل أداة التحقق الأمني. يُرجى المحاولة مجدداً."));
    };
    document.head.appendChild(script);
  });

  return turnstileLoaderPromise;
}

export async function verifyTurnstileToken(token: string, country: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch("/api/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, country }),
      signal: AbortSignal.timeout(10000),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new Error("انتهت مهلة الاتصال بخادم التحقق. حاول مرة أخرى.");
    }
    throw new Error("تعذّر الوصول إلى خادم صُدفة. تحقق من اتصالك بالإنترنت.");
  }

  if (!response.ok) {
    if (response.status === 503) {
      throw new Error("لم يكتمل إعداد خادم صُدفة بعد. أضف مفاتيح الحماية ثم أعد المحاولة.");
    }
    throw new Error("رفض الخادم رمز التحقق الأمني. يُرجى المحاولة مجدداً.");
  }

  let data: { ok?: unknown; ticket?: unknown };
  try {
    data = await response.json() as { ok?: unknown; ticket?: unknown };
  } catch {
    throw new Error("استجابة غير صالحة من خادم التحقق.");
  }

  if (data.ok !== true || typeof data.ticket !== "string" || !data.ticket) {
    throw new Error("فشل التحقق الأمني. يُرجى المحاولة مرة أخرى.");
  }
  return data.ticket;
}

export function buildWebSocketUrl(ticket?: string | null): string {
  const url = new URL("/ws", window.location.origin);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  if (ticket) url.searchParams.set("ticket", ticket);
  return url.toString();
}

export function parseServerCountry(payload: Record<string, unknown>): ServerCountry | null {
  const nested =
    payload.country && typeof payload.country === "object"
      ? (payload.country as Record<string, unknown>)
      : null;
  const code = nested ? nested.code : payload.code;
  const name = nested ? nested.name : payload.name;

  if (typeof code === "string" && typeof name === "string" && code && name) {
    return { code: code.toUpperCase(), name };
  }
  return null;
}

export function formatMessageTime(): string {
  try {
    return new Intl.DateTimeFormat("ar", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());
  } catch {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  }
}