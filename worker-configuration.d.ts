/// <reference types="@cloudflare/workers-types" />

interface Env {
  ASSETS: Fetcher;
  MATCHMAKER: DurableObjectNamespace;
  CHAT_ROOM: DurableObjectNamespace;
  ROOM_DIRECTORY: DurableObjectNamespace;
  ADMIN_INBOX: DurableObjectNamespace;
  ADMIN_PASSWORD?: string;
  SESSION_SECRET?: string;
}