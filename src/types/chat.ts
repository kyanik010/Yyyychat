export interface ArabCountry {
  code: string;
  nameAr: string;
  flag: string;
  regionAr: string;
}

export interface ServerCountry {
  code: string;
  name: string;
}

export type ChatSocketStatus =
  | "idle"
  | "connecting"
  | "waiting"
  | "matched"
  | "busy"
  | "ended"
  | "closed";

export type AppScreen = "landing" | "chat" | "ended_by_user";

export interface ChatMessage {
  id: number;
  text: string;
  kind: "me" | "them" | "end" | "system";
  timestamp: string;
}

export type ActionMode = "idle" | "skip" | "next";
