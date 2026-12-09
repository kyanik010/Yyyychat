import type { ServerCountry } from "../types/chat";

export const API_BASE_URL = "https://api.twostrangers.dev";
export const WS_BASE_URL = "wss://api.twostrangers.dev/ws";
export const TURNSTILE_SITEKEY = "0x4AAAAAAGnGip_72fow1GtA";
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

export function loadTurnstileWidget(): Promise<TurnstileInstance> {
  if (typeof window !== "undefined" && window.turnstile) {
    return Promise.resolve(window.turnstile);
  }
  if (turnstileLoaderPromise) {
    return turnstileLoaderPromise;
  }

  turnstileLoaderPromise = new Promise<TurnstileInstance>((resolve, reject) => {
    window.__onTwoStrangersTurnstileLoad = () => {
      delete window.__onTwoStrangersTurnstileLoad;
      if (window.turnstile) {
        resolve(window.turnstile);
      } else {
        turnstileLoaderPromise = null;
        reject(new Error("تعذّر تهيئة أداة التحقق الأمني."));
      }
    };

    const existing = document.querySelector('script[data-twostrangers-turnstile="true"]');
    if (existing) {
      existing.remove();
    }

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.dataset.twostrangersTurnstile = "true";
    script.onerror = () => {
      delete window.__onTwoStrangersTurnstileLoad;
      turnstileLoaderPromise = null;
      reject(new Error("تعذّر تحميل أداة التحقق الأمني. يُرجى المحاولة مجدداً."));
    };
    document.head.appendChild(script);
  });

  return turnstileLoaderPromise;
}

export async function verifyTurnstileToken(token: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
      signal: AbortSignal.timeout(10000),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new Error("انتهت مهلة الاتصال بخادم التحقق. حاول مرة أخرى.");
    }
    throw new Error(
      "تعذّر الوصول إلى خادم التحقق الأصلي. قد يمنع الخادم الطلبات من هذا النطاق (CORS) أو توجد مشكلة في الشبكة."
    );
  }

  if (!response.ok) {
    throw new Error("رفض الخادم رمز التحقق الأمني. يُرجى المحاولة مجدداً.");
  }

  let data: { ok?: unknown; ticket?: unknown };
  try {
    data = (await response.json()) as { ok?: unknown; ticket?: unknown };
  } catch {
    throw new Error("استجابة غير صالحة من خادم التحقق.");
  }

  if (data.ok !== true || typeof data.ticket !== "string" || data.ticket.length === 0) {
    throw new Error("فشل التحقق الأمني. يُرجى المحاولة مرة أخرى.");
  }

  return data.ticket;
}

export function buildWebSocketUrl(ticket?: string | null): string {
  return ticket ? `${WS_BASE_URL}?ticket=${encodeURIComponent(ticket)}` : WS_BASE_URL;
}

export function parseServerCountry(payload: Record<string, unknown>): ServerCountry | null {
  const nested =
    payload.country && typeof payload.country === "object"
      ? (payload.country as Record<string, unknown>)
      : null;
  const code = nested ? nested.code : payload.code;
  const name = nested ? nested.name : payload.name;

  if (typeof code === "string" && typeof name === "string" && code && name) {
    return {
      code: code.toUpperCase(),
      name,
    };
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
