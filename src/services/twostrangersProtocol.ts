import type { ServerCountry } from "../types/chat";

export const TYPING_IDLE_MS = 1400;
export const TYPING_THROTTLE_MS = 1500;
export const PEER_TYPING_HIDE_MS = 2600;
export const MAX_MESSAGES = 400;
export const MAX_MESSAGE_LENGTH = 1000;

export function buildWebSocketUrl(countryCode: string): string {
  const url = new URL("/ws", window.location.origin);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.searchParams.set("country", countryCode.trim().toUpperCase());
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