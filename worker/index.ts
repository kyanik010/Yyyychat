import { DurableObject } from "cloudflare:workers";
import { isValidChatRoomId } from "../shared/rooms";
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

interface SocketAttachment {
  id: string;
  country: string;
  state: "waiting" | "matched" | "idle";
  peerId: string | null;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // 1. Existing 1-on-1 Random Chat WebSocket (Matchmaker — completely isolated)
    if (url.pathname === "/ws") {
      if (request.method !== "GET" || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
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
    if (url.pathname === "/api/rooms/stats" && request.method === "GET") {
      const id = env.ROOM_DIRECTORY.idFromName("global-rooms");
      return env.ROOM_DIRECTORY.get(id).fetch(request);
    }

    const roomWsMatch = url.pathname.match(/^\/ws\/room\/([a-z0-9-]+)$/);
    if (roomWsMatch) {
      if (request.method !== "GET" || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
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

    const country = (request.headers.get("X-Sodfa-Country") || "").trim().toUpperCase();
    if (!ALLOWED_COUNTRIES.has(country)) {
      return new Response("Invalid country", { status: 400 });
    }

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
}