import { DurableObject } from "cloudflare:workers";
import { isValidChatRoomId } from "../shared/rooms";
import {
  buildAdminSsrHtml,
  buildNotFoundHtml,
  buildRobotsTxt,
  buildSitemapXml,
  CANONICAL_ORIGIN,
  getPublicRouteByPath,
  isAdminPath,
  isKnownAppRoute,
  normalizePathname,
  PRIMARY_HOST,
  WORKER_DEV_HOST,
} from "../shared/seo";
import { AdminInbox } from "./adminInboxDo";
import { ChatRoom } from "./chatRoomDo";
import { RoomDirectory } from "./roomDirectoryDo";
import { jsonResponse, sameOrigin } from "./security";

export { AdminInbox, ChatRoom, RoomDirectory };

const ALLOWED_COUNTRIES = new Set([
  "DZ", "BH", "KM", "DJ", "EG", "IQ", "JO", "KW", "LB", "LY", "MR",
  "MA", "OM", "PS", "QA", "SA", "SO", "SD", "SY", "TN", "AE", "YE",
]);
const MAX_MESSAGE_LENGTH = 1000;

const QUEUE_COOLDOWN_MS = 700;

interface SocketAttachment {
  id: string;
  country: string;
  state: "waiting" | "matched" | "idle" | "closed";
  peerId: string | null;
  lastQueueAt?: number;
}

interface HtmlMetaInjection {
  title: string;
  description: string;
  robots: string;
  canonicalUrl: string;
  ssrHtml: string;
  jsonLd: Record<string, unknown> | null;
}

async function fetchBaseHtmlTemplate(request: Request, env: Env, origin: string): Promise<Response> {
  const candidates = [new URL("/index.html", origin).toString(), new URL("/", origin).toString()];
  for (const target of candidates) {
    const res = await env.ASSETS.fetch(
      new Request(target, {
        method: "GET",
        headers: new Headers({
          Accept: request.headers.get("Accept") || "text/html",
        }),
      })
    );
    const contentType = res.headers.get("Content-Type") || "";
    if (res.ok && contentType.includes("text/html")) {
      return res;
    }
  }
  return new Response("<!doctype html><html><head><title>صُدفة</title></head><body><div id=\"root\"></div></body></html>", {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

function renderSeoHtmlResponse(
  baseResponse: Response,
  meta: HtmlMetaInjection,
  extraHeaders: Record<string, string>
): Response {
  const rewriter = new HTMLRewriter()
    .on("title", {
      element(el) {
        el.setInnerContent(meta.title);
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute("content", meta.description);
      },
    })
    .on('meta[name="robots"]', {
      element(el) {
        el.setAttribute("content", meta.robots);
      },
    })
    .on('link[rel="canonical"]', {
      element(el) {
        el.setAttribute("href", meta.canonicalUrl);
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute("content", meta.title);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute("content", meta.description);
      },
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute("content", meta.canonicalUrl);
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute("content", meta.title);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute("content", meta.description);
      },
    })
    .on("head", {
      element(el) {
        if (meta.jsonLd) {
          const safeJson = JSON.stringify(meta.jsonLd).replace(/</g, "\\u003c");
          el.append(`<script type="application/ld+json">${safeJson}</script>`, { html: true });
        }
      },
    })
    .on("div#root", {
      element(el) {
        el.setInnerContent(meta.ssrHtml, { html: true });
      },
    });

  const transformed = rewriter.transform(baseResponse);
  const headers = new Headers(transformed.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.delete("Content-Length");
  for (const [k, v] of Object.entries(extraHeaders)) {
    headers.set(k, v);
  }
  return new Response(transformed.body, {
    status: 200,
    headers,
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const method = request.method.toUpperCase();

    // 1. Existing 1-on-1 Random Chat WebSocket (Matchmaker — completely isolated)
    if (url.pathname === "/ws") {
      if (method !== "GET" || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return new Response("WebSocket upgrade required", { status: 426 });
      }
      if (!sameOrigin(request)) return new Response("Origin not allowed", { status: 403 });

      const country = (url.searchParams.get("country") || "").trim().toUpperCase();
      if (!ALLOWED_COUNTRIES.has(country)) {
        return new Response("Invalid country", { status: 400 });
      }

      const headers = new Headers(request.headers);
      headers.set("X-Sodfa-Country", country);
      const internalRequest = new Request(request, { headers });
      const id = env.MATCHMAKER.idFromName("global-lobby");
      return env.MATCHMAKER.get(id).fetch(internalRequest);
    }

    // 2. Public Chat Rooms Stats & WebSockets (isolated from Matchmaker)
    if (url.pathname === "/api/rooms/stats" && method === "GET") {
      const id = env.ROOM_DIRECTORY.idFromName("global-rooms");
      return env.ROOM_DIRECTORY.get(id).fetch(request);
    }

    const roomWsMatch = url.pathname.match(/^\/ws\/room\/([a-z0-9-]+)$/);
    if (roomWsMatch) {
      if (method !== "GET" || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return new Response("WebSocket upgrade required", { status: 426 });
      }
      if (!sameOrigin(request)) return new Response("Origin not allowed", { status: 403 });

      const roomId = roomWsMatch[1];
      if (!isValidChatRoomId(roomId)) {
        return new Response("Unknown room", { status: 404 });
      }

      const clientId = (url.searchParams.get("clientId") || "").trim().slice(0, 64);
      const nick = (url.searchParams.get("nick") || "").trim().slice(0, 24);
      if (!clientId) {
        return new Response("Missing client identifier", { status: 400 });
      }

      const headers = new Headers(request.headers);
      headers.set("X-Sodfa-Room-Id", roomId);
      headers.set("X-Sodfa-Client-Id", clientId);
      headers.set("X-Sodfa-Nick", nick);
      const internalRequest = new Request(request, { headers });
      const id = env.CHAT_ROOM.idFromName(`room:${roomId}`);
      return env.CHAT_ROOM.get(id).fetch(internalRequest);
    }

    // 3. Feedback & Admin Inbox APIs and Notification WebSockets
    if (
      url.pathname.startsWith("/api/feedback/") ||
      url.pathname.startsWith("/api/admin/") ||
      url.pathname === "/ws/inbox/user" ||
      url.pathname === "/ws/inbox/admin"
    ) {
      if (!sameOrigin(request)) {
        if (url.pathname.startsWith("/ws/")) {
          return new Response("Origin not allowed", { status: 403 });
        }
        return jsonResponse({ ok: false, error: "origin_not_allowed" }, 403);
      }
      const id = env.ADMIN_INBOX.idFromName("global-inbox");
      return env.ADMIN_INBOX.get(id).fetch(request);
    }

    // Reject unknown /api/* or /ws/* endpoints with clean non-HTML responses
    if (url.pathname.startsWith("/api/")) {
      return jsonResponse({ ok: false, error: "not_found" }, 404);
    }
    if (url.pathname.startsWith("/ws/")) {
      return new Response("Not found", { status: 404 });
    }

    const hostname = url.hostname.toLowerCase();
    const isWorkerDevHost = hostname === WORKER_DEV_HOST || hostname.endsWith(".workers.dev");
    const isWwwPrimary = hostname === `www.${PRIMARY_HOST}`;

    // 4. Crawlers & Sitemap (real text/plain & application/xml, never HTML fallback)
    if ((method === "GET" || method === "HEAD") && url.pathname === "/robots.txt") {
      const headers = new Headers({
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600, must-revalidate",
        "X-Content-Type-Options": "nosniff",
      });
      if (isWorkerDevHost || isWwwPrimary) {
        headers.set("X-Robots-Tag", "noindex, nofollow");
      }
      return new Response(buildRobotsTxt(), { status: 200, headers });
    }

    if ((method === "GET" || method === "HEAD") && url.pathname === "/sitemap.xml") {
      const headers = new Headers({
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600, must-revalidate",
        "X-Content-Type-Options": "nosniff",
      });
      if (isWorkerDevHost || isWwwPrimary) {
        headers.set("X-Robots-Tag", "noindex, nofollow");
      }
      return new Response(buildSitemapXml(), { status: 200, headers });
    }

    // 5. Canonicalize /index.html and valid app routes (trailing slash + host deduplication)
    if (method === "GET" || method === "HEAD") {
      if (url.pathname === "/index.html") {
        const destOrigin = isWorkerDevHost || isWwwPrimary ? CANONICAL_ORIGIN : url.origin;
        const headers = new Headers({
          Location: `${destOrigin}/${url.search}`,
          "Cache-Control": "public, max-age=300",
        });
        if (isWorkerDevHost) headers.set("X-Robots-Tag", "noindex, nofollow");
        return new Response(null, { status: 301, headers });
      }

      const normalized = normalizePathname(url.pathname);
      if (isKnownAppRoute(normalized)) {
        // Prevent competing duplicate hostnames (workers.dev & www) from indexing separately
        if (isWorkerDevHost || isWwwPrimary) {
          const headers = new Headers({
            Location: `${CANONICAL_ORIGIN}${normalized}${url.search}`,
            "X-Robots-Tag": "noindex, nofollow",
            "Cache-Control": "public, max-age=300",
          });
          return new Response(null, { status: 301, headers });
        }

        // Normalize trailing slash on known routes in a single 301 hop
        if (url.pathname !== "/" && url.pathname.endsWith("/")) {
          return new Response(null, {
            status: 301,
            headers: {
              Location: `${url.origin}${normalized}${url.search}`,
              "Cache-Control": "public, max-age=3600",
            },
          });
        }

        // Serve /admin with strict noindex + no-store while keeping AdminPortal & auth intact
        if (isAdminPath(normalized)) {
          const baseRes = await fetchBaseHtmlTemplate(request, env, url.origin);
          return renderSeoHtmlResponse(
            baseRes,
            {
              title: "بوابة إدارة صُدفة",
              description: "بوابة إدارة منصة صُدفة — يتطلب الوصول تسجيل دخول المدير المصرح له.",
              robots: "noindex, nofollow, noarchive",
              canonicalUrl: `${CANONICAL_ORIGIN}/admin`,
              ssrHtml: buildAdminSsrHtml(),
              jsonLd: null,
            },
            {
              "X-Robots-Tag": "noindex, nofollow, noarchive",
              "Cache-Control": "private, no-store",
              "Referrer-Policy": "no-referrer",
            }
          );
        }

        // Serve public indexable routes with unique metadata, canonical, JSON-LD, and semantic SSR HTML
        const publicRoute = getPublicRouteByPath(normalized);
        if (publicRoute) {
          const baseRes = await fetchBaseHtmlTemplate(request, env, url.origin);
          return renderSeoHtmlResponse(
            baseRes,
            {
              title: publicRoute.title,
              description: publicRoute.description,
              robots: "index, follow, max-image-preview:large",
              canonicalUrl: `${CANONICAL_ORIGIN}${publicRoute.path}`,
              ssrHtml: publicRoute.ssrHtml,
              jsonLd: publicRoute.jsonLd,
            },
            {
              "Cache-Control": "public, max-age=0, must-revalidate",
              "Referrer-Policy": "strict-origin-when-cross-origin",
            }
          );
        }
      }
    }

    // 6. Serve real static assets (and Vite dev modules) or return genuine HTTP 404
    const assetRes = await env.ASSETS.fetch(request);
    if (assetRes.status !== 404) {
      if (url.pathname.startsWith("/assets/sodfa-logo")) {
        const headers = new Headers(assetRes.headers);
        headers.set("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");
        return new Response(assetRes.body, {
          status: assetRes.status,
          statusText: assetRes.statusText,
          headers,
        });
      }
      return assetRes;
    }

    return new Response(buildNotFoundHtml(url.pathname), {
      status: 404,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  },
};

export class Matchmaker extends DurableObject<Env> {
  private static readonly ONLINE_BROADCAST_COOLDOWN_MS = 3000;
  private lastBroadcastOnlineCount: number | null = null;
  private lastBroadcastAt = 0;
  private pendingOnlineAlarm = false;

  private attachment(socket: WebSocket): SocketAttachment | null {
    try {
      return socket.deserializeAttachment() as SocketAttachment;
    } catch {
      return null;
    }
  }

  private isSocketActive(socket: WebSocket): boolean {
    return socket.readyState !== 2 && socket.readyState !== 3;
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

  private activeSockets(excludeSocket?: WebSocket): WebSocket[] {
    const active: WebSocket[] = [];
    for (const socket of this.ctx.getWebSockets()) {
      if (excludeSocket && socket === excludeSocket) continue;
      if (!this.isSocketActive(socket)) continue;
      active.push(socket);
    }
    return active;
  }

  private broadcastOnline(excludeSocket?: WebSocket, includeExcludedInCount = false): void {
    const sockets = this.activeSockets(excludeSocket);
    const count =
      sockets.length + (includeExcludedInCount && excludeSocket && this.isSocketActive(excludeSocket) ? 1 : 0);
    if (this.lastBroadcastOnlineCount === count) return;
    if (sockets.length === 0) {
      this.lastBroadcastOnlineCount = count;
      return;
    }

    const now = Date.now();
    if (now - this.lastBroadcastAt < Matchmaker.ONLINE_BROADCAST_COOLDOWN_MS) {
      if (!this.pendingOnlineAlarm) {
        this.pendingOnlineAlarm = true;
        void this.ctx.storage.setAlarm(now + Matchmaker.ONLINE_BROADCAST_COOLDOWN_MS).catch(() => {
          this.pendingOnlineAlarm = false;
        });
      }
      return;
    }

    this.lastBroadcastOnlineCount = count;
    this.lastBroadcastAt = now;
    const serialized = JSON.stringify({ t: "online", count });
    for (const socket of sockets) {
      try {
        socket.send(serialized);
      } catch {
        // Ignore closed sockets
      }
    }
  }

  async alarm(): Promise<void> {
    this.pendingOnlineAlarm = false;
    const sockets = this.activeSockets();
    const count = sockets.length;
    if (this.lastBroadcastOnlineCount === count) return;
    this.lastBroadcastOnlineCount = count;
    this.lastBroadcastAt = Date.now();
    if (count === 0) return;

    const serialized = JSON.stringify({ t: "online", count });
    for (const socket of sockets) {
      try {
        socket.send(serialized);
      } catch {
        // Ignore closed sockets
      }
    }
  }

  private findPeer(peerId: string): WebSocket | undefined {
    const tagged = this.ctx.getWebSockets(`id:${peerId}`);
    for (const socket of tagged) {
      if (this.isSocketActive(socket)) return socket;
    }
    // Backward-compatible fallback for any pre-existing untagged sockets
    return this.sockets().find(
      (socket) => this.isSocketActive(socket) && this.attachment(socket)?.id === peerId
    );
  }

  private async queue(socket: WebSocket, queueTimestamp: number): Promise<void> {
    const current = this.attachment(socket);
    if (!current || current.state === "closed") return;

    const countryTagged = this.ctx.getWebSockets(`country:${current.country}`);
    const candidates = countryTagged.length > 0 ? countryTagged : this.sockets();

    let waitingPeer: WebSocket | undefined;
    let peer: SocketAttachment | null = null;
    for (const candidate of candidates) {
      if (candidate === socket || !this.isSocketActive(candidate)) continue;
      const data = this.attachment(candidate);
      if (
        data &&
        data.state === "waiting" &&
        data.country === current.country &&
        data.id !== current.id
      ) {
        waitingPeer = candidate;
        peer = data;
        break;
      }
    }

    if (!waitingPeer || !peer) {
      socket.serializeAttachment({
        ...current,
        state: "waiting",
        peerId: null,
        lastQueueAt: queueTimestamp,
      } satisfies SocketAttachment);
      this.send(socket, { t: "waiting" });
      return;
    }

    socket.serializeAttachment({
      ...current,
      state: "matched",
      peerId: peer.id,
      lastQueueAt: queueTimestamp,
    } satisfies SocketAttachment);
    waitingPeer.serializeAttachment({
      ...peer,
      state: "matched",
      peerId: current.id,
    } satisfies SocketAttachment);
    this.send(socket, { t: "matched", code: peer.country, name: peer.country });
    this.send(waitingPeer, { t: "matched", code: current.country, name: current.country });
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("WebSocket upgrade required", { status: 426 });
    }

    const country = (request.headers.get("X-Sodfa-Country") || "").trim().toUpperCase();
    if (!ALLOWED_COUNTRIES.has(country)) {
      return new Response("Invalid country", { status: 400 });
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    const id = crypto.randomUUID();
    const attachment: SocketAttachment = {
      id,
      country,
      state: "idle",
      peerId: null,
      lastQueueAt: 0,
    };
    server.serializeAttachment(attachment);
    this.ctx.acceptWebSocket(server, [`id:${id}`, `country:${country}`]);

    const count = this.activeSockets().length;
    this.send(server, { t: "country", code: country, name: country });
    this.send(server, { t: "online", count });
    this.broadcastOnline(server, true);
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
    if (!current || current.state === "closed") return;

    if (payload.t === "join" || payload.t === "next") {
      if (payload.t === "join" && (current.state === "waiting" || current.state === "matched")) {
        return;
      }

      const now = Date.now();
      if (now - (current.lastQueueAt ?? 0) < QUEUE_COOLDOWN_MS) {
        return;
      }

      if (current.peerId) {
        const peerSocket = this.findPeer(current.peerId);
        if (peerSocket) {
          const peer = this.attachment(peerSocket);
          if (peer && peer.peerId === current.id) {
            peerSocket.serializeAttachment({ ...peer, state: "idle", peerId: null } satisfies SocketAttachment);
            this.send(peerSocket, { t: "peer-left" });
          }
        }
      }
      socket.serializeAttachment({
        ...current,
        state: "idle",
        peerId: null,
        lastQueueAt: now,
      } satisfies SocketAttachment);
      await this.queue(socket, now);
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
    if (!current || current.state === "closed") return;

    if (current.peerId) {
      const peerSocket = this.findPeer(current.peerId);
      if (peerSocket) {
        const peer = this.attachment(peerSocket);
        if (peer && peer.peerId === current.id) {
          peerSocket.serializeAttachment({ ...peer, state: "idle", peerId: null } satisfies SocketAttachment);
          this.send(peerSocket, { t: "peer-left" });
        }
      }
    }

    try {
      socket.serializeAttachment({
        ...current,
        state: "closed",
        peerId: null,
      } satisfies SocketAttachment);
    } catch {
      // Ignore closed socket serialization
    }

    this.broadcastOnline(socket, false);
  }
}