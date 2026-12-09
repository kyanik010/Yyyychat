import { DurableObject } from "cloudflare:workers";

const ALLOWED_COUNTRIES = new Set([
  "DZ", "BH", "KM", "DJ", "EG", "IQ", "JO", "KW", "LB", "LY", "MR",
  "MA", "OM", "PS", "QA", "SA", "SO", "SD", "SY", "TN", "AE", "YE",
]);
const MAX_MESSAGE_LENGTH = 1000;
const TICKET_TTL_SECONDS = 300;

interface TicketPayload {
  country: string;
  exp: number;
  nonce: string;
}

interface SocketAttachment {
  id: string;
  country: string;
  state: "waiting" | "matched" | "idle";
  peerId: string | null;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function signTicket(payload: TicketPayload, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const body = encodeBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return body + "." + encodeBase64Url(new Uint8Array(signature));
}

async function verifyTicket(ticket: string, secret: string): Promise<TicketPayload | null> {
  try {
    const [body, signature, extra] = ticket.split(".");
    if (!body || !signature || extra) return null;
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      decodeBase64Url(signature),
      new TextEncoder().encode(body),
    );
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(body))) as TicketPayload;
    if (
      !payload ||
      typeof payload.country !== "string" ||
      !ALLOWED_COUNTRIES.has(payload.country) ||
      typeof payload.exp !== "number" ||
      payload.exp < Math.floor(Date.now() / 1000) ||
      typeof payload.nonce !== "string"
    ) return null;
    return payload;
  } catch {
    return null;
  }
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  return !origin || origin === new URL(request.url).origin;
}

async function verifyTurnstile(token: string, request: Request, env: Env): Promise<boolean> {
  const form = new FormData();
  form.set("secret", env.TURNSTILE_SECRET_KEY);
  form.set("response", token);
  const ip = request.headers.get("CF-Connecting-IP");
  if (ip) form.set("remoteip", ip);

  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
    });
    if (!response.ok) return false;
    const result = await response.json() as { success?: boolean; action?: string; hostname?: string };
    const expectedHost = new URL(request.url).hostname;
    return result.success === true &&
      result.action === "start_chat" &&
      result.hostname === expectedHost;
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/config" && request.method === "GET") {
      return json({ turnstileSiteKey: env.TURNSTILE_SITE_KEY });
    }

    if (url.pathname === "/api/verify" && request.method === "POST") {
      if (!sameOrigin(request)) return json({ ok: false, error: "origin_not_allowed" }, 403);
      if (!env.TURNSTILE_SECRET_KEY || !env.TURNSTILE_SITE_KEY || !env.TICKET_SECRET) {
        return json({ ok: false, error: "server_not_configured" }, 503);
      }

      let body: { token?: unknown; country?: unknown };
      try {
        body = await request.json() as { token?: unknown; country?: unknown };
      } catch {
        return json({ ok: false, error: "invalid_json" }, 400);
      }

      if (typeof body.token !== "string" || body.token.length < 10 || body.token.length > 4096) {
        return json({ ok: false, error: "invalid_token" }, 400);
      }
      const country = typeof body.country === "string" ? body.country.toUpperCase() : "";
      if (!ALLOWED_COUNTRIES.has(country)) {
        return json({ ok: false, error: "invalid_country" }, 400);
      }

      const verified = await verifyTurnstile(body.token, request, env);
      if (!verified) return json({ ok: false, error: "verification_failed" }, 403);

      const payload: TicketPayload = {
        country,
        exp: Math.floor(Date.now() / 1000) + TICKET_TTL_SECONDS,
        nonce: crypto.randomUUID(),
      };
      const ticket = await signTicket(payload, env.TICKET_SECRET);
      return json({ ok: true, ticket });
    }

    if (url.pathname === "/ws") {
      if (request.method !== "GET" || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return new Response("WebSocket upgrade required", { status: 426 });
      }
      if (!sameOrigin(request)) return new Response("Origin not allowed", { status: 403 });

      const ticket = url.searchParams.get("ticket") || "";
      if (!env.TICKET_SECRET) return new Response("Server not configured", { status: 503 });
      const payload = await verifyTicket(ticket, env.TICKET_SECRET);
      if (!payload) return new Response("Invalid or expired ticket", { status: 401 });

      const headers = new Headers(request.headers);
      headers.set("X-Sodfa-Country", payload.country);
      headers.set("X-Sodfa-Nonce", payload.nonce);
      headers.set("X-Sodfa-Ticket-Expires", String(payload.exp));
      const internalRequest = new Request(request, { headers });
      const id = env.MATCHMAKER.idFromName("global-lobby");
      return env.MATCHMAKER.get(id).fetch(internalRequest);
    }

    return env.ASSETS.fetch(request);
  },
};

export class Matchmaker extends DurableObject<Env> {
  private attachment(socket: WebSocket): SocketAttachment | null {
    try {
      return socket.deserializeAttachment() as SocketAttachment;
    } catch {
      return null;
    }
  }

  private send(socket: WebSocket, payload: Record<string, unknown>): void {
    try {
      socket.send(JSON.stringify(payload));
    } catch {
      // The peer may have disconnected between lookup and send.
    }
  }

  private sockets(): WebSocket[] {
    return this.ctx.getWebSockets();
  }

  private broadcastOnline(): void {
    const count = this.sockets().length;
    for (const socket of this.sockets()) this.send(socket, { t: "online", count });
  }

  private findPeer(peerId: string): WebSocket | undefined {
    return this.sockets().find((socket) => this.attachment(socket)?.id === peerId);
  }

  private async queue(socket: WebSocket): Promise<void> {
    const current = this.attachment(socket);
    if (!current) return;

    const waitingPeer = this.sockets().find((candidate) => {
      if (candidate === socket) return false;
      const data = this.attachment(candidate);
      return data?.state === "waiting" && data.country === current.country;
    });

    if (!waitingPeer) {
      socket.serializeAttachment({ ...current, state: "waiting", peerId: null } satisfies SocketAttachment);
      this.send(socket, { t: "waiting" });
      this.broadcastOnline();
      return;
    }

    const peer = this.attachment(waitingPeer);
    if (!peer) {
      socket.serializeAttachment({ ...current, state: "waiting", peerId: null } satisfies SocketAttachment);
      this.send(socket, { t: "waiting" });
      return;
    }

    socket.serializeAttachment({ ...current, state: "matched", peerId: peer.id } satisfies SocketAttachment);
    waitingPeer.serializeAttachment({ ...peer, state: "matched", peerId: current.id } satisfies SocketAttachment);
    this.send(socket, { t: "matched", code: peer.country, name: peer.country });
    this.send(waitingPeer, { t: "matched", code: current.country, name: current.country });
    this.broadcastOnline();
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("WebSocket upgrade required", { status: 426 });
    }

    const country = request.headers.get("X-Sodfa-Country") || "";
    const nonce = request.headers.get("X-Sodfa-Nonce") || "";
    const expires = Number(request.headers.get("X-Sodfa-Ticket-Expires") || 0);
    if (!ALLOWED_COUNTRIES.has(country) || !nonce || expires < Math.floor(Date.now() / 1000)) {
      return new Response("Invalid connection ticket", { status: 401 });
    }

    const accepted = await this.ctx.blockConcurrencyWhile(async () => {
      const key = "used-ticket:" + nonce;
      const previous = await this.ctx.storage.get<number>(key);
      if (previous) return false;
      await this.ctx.storage.put(key, expires);
      const alarm = await this.ctx.storage.getAlarm();
      if (alarm === null) await this.ctx.storage.setAlarm(Date.now() + 60_000);
      return true;
    });
    if (!accepted) return new Response("Ticket already used", { status: 401 });

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    const attachment: SocketAttachment = {
      id: crypto.randomUUID(),
      country,
      state: "idle",
      peerId: null,
    };
    server.serializeAttachment(attachment);
    this.ctx.acceptWebSocket(server);
    this.send(server, { t: "country", code: country, name: country });
    this.send(server, { t: "online", count: this.sockets().length });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== "string" || message.length > 5000) return;
    let payload: { t?: unknown; m?: unknown };
    try {
      payload = JSON.parse(message) as { t?: unknown; m?: unknown };
    } catch {
      return;
    }

    const current = this.attachment(socket);
    if (!current) return;

    if (payload.t === "join" || payload.t === "next") {
      if (current.peerId) {
        const peerSocket = this.findPeer(current.peerId);
        if (peerSocket) {
          const peer = this.attachment(peerSocket);
          if (peer) {
            peerSocket.serializeAttachment({ ...peer, state: "idle", peerId: null } satisfies SocketAttachment);
            this.send(peerSocket, { t: "peer-left" });
          }
        }
      }
      socket.serializeAttachment({ ...current, state: "idle", peerId: null } satisfies SocketAttachment);
      await this.queue(socket);
      return;
    }

    if (payload.t === "msg") {
      if (typeof payload.m !== "string") return;
      const text = payload.m.trim().slice(0, MAX_MESSAGE_LENGTH);
      if (!text || current.state !== "matched" || !current.peerId) return;
      const peer = this.findPeer(current.peerId);
      if (peer) this.send(peer, { t: "msg", m: text });
      return;
    }

    if (payload.t === "typing" || payload.t === "stop") {
      if (current.state !== "matched" || !current.peerId) return;
      const peer = this.findPeer(current.peerId);
      if (peer) this.send(peer, { t: payload.t });
    }
  }

  async webSocketClose(socket: WebSocket): Promise<void> {
    await this.handleDisconnect(socket);
  }

  async webSocketError(socket: WebSocket): Promise<void> {
    await this.handleDisconnect(socket);
  }

  private async handleDisconnect(socket: WebSocket): Promise<void> {
    const current = this.attachment(socket);
    if (current?.peerId) {
      const peerSocket = this.findPeer(current.peerId);
      if (peerSocket) {
        const peer = this.attachment(peerSocket);
        if (peer) {
          peerSocket.serializeAttachment({ ...peer, state: "idle", peerId: null } satisfies SocketAttachment);
          this.send(peerSocket, { t: "peer-left" });
        }
      }
    }
    this.broadcastOnline();
  }

  async alarm(): Promise<void> {
    const entries = await this.ctx.storage.list<number>({ prefix: "used-ticket:" });
    let nextAlarm: number | null = null;
    const now = Math.floor(Date.now() / 1000);
    for (const [key, expiry] of entries) {
      if (expiry <= now) {
        await this.ctx.storage.delete(key);
      } else {
        const candidate = expiry * 1000 + 1000;
        nextAlarm = nextAlarm === null ? candidate : Math.min(nextAlarm, candidate);
      }
    }
    if (nextAlarm !== null) await this.ctx.storage.setAlarm(nextAlarm);
  }
}