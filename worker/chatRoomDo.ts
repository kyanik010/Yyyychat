import { DurableObject } from "cloudflare:workers";
import { isValidChatRoomId } from "../shared/rooms";
import { sanitizeSingleLine } from "./security";

const MAX_ROOM_MESSAGE_LENGTH = 500;
const MAX_HISTORY_MESSAGES = 60;
const HISTORY_PRUNE_INTERVAL = 20;
const RATE_WINDOW_MS = 6000;
const RATE_MAX_MESSAGES = 5;
const MIN_MESSAGE_INTERVAL_MS = 500;

interface RoomMessageRecord {
  id: string;
  senderId: string;
  senderNick: string;
  text: string;
  timestamp: number;
}

interface RoomSocketAttachment {
  roomId: string;
  clientId: string;
  nick: string;
  msgTimestamps: number[];
  lastMsgBody: string;
  lastMsgAt: number;
  duplicateCount: number;
}

export class ChatRoom extends DurableObject<Env> {
  private schemaReady = false;
  private lastSyncedCount: number | null = null;

  private ensureSchema(): void {
    if (this.schemaReady) return;
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS room_messages (
        seq INTEGER PRIMARY KEY AUTOINCREMENT,
        msg_id TEXT NOT NULL,
        sender_id TEXT NOT NULL,
        sender_nick TEXT NOT NULL,
        body TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS room_moderation (
        client_id TEXT PRIMARY KEY,
        action TEXT NOT NULL,
        reason TEXT,
        expires_at INTEGER NOT NULL
      );
    `);
    this.schemaReady = true;
  }

  private getAttachment(socket: WebSocket): RoomSocketAttachment | null {
    try {
      return socket.deserializeAttachment() as RoomSocketAttachment;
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
      // Ignore closed socket writes
    }
  }

  private broadcast(payload: Record<string, unknown>, excludeSocket?: WebSocket): void {
    const serialized = JSON.stringify(payload);
    for (const socket of this.ctx.getWebSockets()) {
      if (excludeSocket && socket === excludeSocket) continue;
      if (!this.isSocketActive(socket)) continue;
      try {
        socket.send(serialized);
      } catch {
        // Ignore stale sockets
      }
    }
  }

  private countUniqueUsers(excludeSocket?: WebSocket): number {
    const ids = new Set<string>();
    for (const socket of this.ctx.getWebSockets()) {
      if (excludeSocket && socket === excludeSocket) continue;
      if (!this.isSocketActive(socket)) continue;
      const att = this.getAttachment(socket);
      if (att?.clientId) ids.add(att.clientId);
    }
    return ids.size;
  }

  private hasClientOtherSocket(clientId: string, excludeSocket: WebSocket): boolean {
    for (const socket of this.ctx.getWebSockets()) {
      if (socket === excludeSocket) continue;
      if (!this.isSocketActive(socket)) continue;
      if (this.getAttachment(socket)?.clientId === clientId) return true;
    }
    return false;
  }

  private async syncDirectoryCount(roomId: string, count: number): Promise<void> {
    if (!isValidChatRoomId(roomId)) return;
    if (this.lastSyncedCount === count) return;
    this.lastSyncedCount = count;
    try {
      const id = this.env.ROOM_DIRECTORY.idFromName("global-rooms");
      await this.env.ROOM_DIRECTORY.get(id).fetch("https://internal/internal/rooms/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId, count }),
      });
    } catch {
      // Directory update failure should never disrupt room chat
    }
  }

  private loadHistory(): RoomMessageRecord[] {
    const rows = this.ctx.storage.sql
      .exec<{
        msg_id: string;
        sender_id: string;
        sender_nick: string;
        body: string;
        created_at: number;
      }>(
        `SELECT msg_id, sender_id, sender_nick, body, created_at
         FROM room_messages
         ORDER BY seq DESC
         LIMIT ?`,
        MAX_HISTORY_MESSAGES
      )
      .toArray();
    rows.reverse();
    return rows.map((row) => ({
      id: row.msg_id,
      senderId: row.sender_id,
      senderNick: row.sender_nick,
      text: row.body,
      timestamp: row.created_at,
    }));
  }

  private isModerated(clientId: string): string | null {
    const row = this.ctx.storage.sql
      .exec<{ action: string; expires_at: number }>(
        "SELECT action, expires_at FROM room_moderation WHERE client_id = ?",
        clientId
      )
      .toArray()[0];
    if (!row) return null;
    if (row.expires_at > 0 && row.expires_at < Date.now()) {
      this.ctx.storage.sql.exec("DELETE FROM room_moderation WHERE client_id = ?", clientId);
      return null;
    }
    return row.action;
  }

  async fetch(request: Request): Promise<Response> {
    this.ensureSchema();
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("WebSocket upgrade required", { status: 426 });
    }

    const roomId = request.headers.get("X-Sodfa-Room-Id") || "";
    const clientId = sanitizeSingleLine(request.headers.get("X-Sodfa-Client-Id") || "", 64);
    const rawNick = sanitizeSingleLine(request.headers.get("X-Sodfa-Nick") || "", 24);
    const nick = rawNick.length >= 2 ? rawNick : "عضو صُدفة";

    if (!isValidChatRoomId(roomId) || !clientId) {
      return new Response("Invalid room request", { status: 400 });
    }

    if (this.isModerated(clientId) === "banned") {
      return new Response("Access restricted", { status: 403 });
    }

    // Close any previous socket belonging to the same clientId before counting
    let wasAlreadyPresent = false;
    for (const existing of this.ctx.getWebSockets()) {
      const existingAtt = this.getAttachment(existing);
      if (existingAtt?.clientId === clientId) {
        wasAlreadyPresent = true;
        try {
          existing.close(4001, "Replaced by new connection");
        } catch {
          // Ignore close errors
        }
      }
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    const attachment: RoomSocketAttachment = {
      roomId,
      clientId,
      nick,
      msgTimestamps: [],
      lastMsgBody: "",
      lastMsgAt: 0,
      duplicateCount: 0,
    };
    server.serializeAttachment(attachment);
    this.ctx.acceptWebSocket(server);

    const onlineCount = this.countUniqueUsers();
    const history = this.loadHistory();
    this.send(server, {
      t: "room:init",
      roomId,
      selfId: clientId,
      selfNick: nick,
      onlineCount,
      history,
    });

    if (!wasAlreadyPresent) {
      this.broadcast(
        {
          t: "room:presence",
          onlineCount,
          event: { kind: "join", nick, timestamp: Date.now() },
        },
        server
      );
      this.ctx.waitUntil(this.syncDirectoryCount(roomId, onlineCount));
    }

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw !== "string" || raw.length > 4096) return;

    let payload: { t?: unknown; m?: unknown; nick?: unknown };
    try {
      payload = JSON.parse(raw) as { t?: unknown; m?: unknown; nick?: unknown };
    } catch {
      return;
    }

    const att = this.getAttachment(socket);
    if (!att) return;

    if (payload.t === "room:nick" && typeof payload.nick === "string") {
      const cleanNick = sanitizeSingleLine(payload.nick, 24);
      if (cleanNick.length < 2) {
        this.send(socket, {
          t: "room:error",
          code: "invalid_nick",
          message: "يجب أن يكون الاسم من حرفين على الأقل.",
        });
        return;
      }
      const nextAtt: RoomSocketAttachment = { ...att, nick: cleanNick };
      socket.serializeAttachment(nextAtt);
      this.send(socket, { t: "room:nick_updated", nick: cleanNick });
      return;
    }

    if (payload.t === "room:msg" && typeof payload.m === "string") {
      const modAction = this.isModerated(att.clientId);
      if (modAction === "muted" || modAction === "banned") {
        this.send(socket, {
          t: "room:error",
          code: "restricted",
          message: "تم تقييد الإرسال مؤقتاً لهذا الحساب.",
        });
        return;
      }

      const text = sanitizeSingleLine(payload.m, MAX_ROOM_MESSAGE_LENGTH);
      if (!text) return;

      const now = Date.now();
      if (now - att.lastMsgAt < MIN_MESSAGE_INTERVAL_MS) {
        this.send(socket, {
          t: "room:error",
          code: "rate_limited",
          message: "تمهل قليلاً قبل إرسال الرسالة التالية.",
        });
        return;
      }

      const recent = att.msgTimestamps.filter((ts) => now - ts < RATE_WINDOW_MS);
      if (recent.length >= RATE_MAX_MESSAGES) {
        this.send(socket, {
          t: "room:error",
          code: "rate_limited",
          message: "تم إبطاء الإرسال مؤقتاً لتجنب الإغراق. انتظر بضع ثوانٍ.",
        });
        return;
      }

      let duplicateCount = att.duplicateCount;
      if (text === att.lastMsgBody && now - att.lastMsgAt < 12_000) {
        duplicateCount += 1;
        if (duplicateCount >= 2) {
          this.send(socket, {
            t: "room:error",
            code: "duplicate_spam",
            message: "يرجى عدم تكرار نفس الرسالة بشكل متتابع.",
          });
          return;
        }
      } else {
        duplicateCount = 0;
      }

      const nextAtt: RoomSocketAttachment = {
        ...att,
        msgTimestamps: [...recent, now],
        lastMsgBody: text,
        lastMsgAt: now,
        duplicateCount,
      };
      socket.serializeAttachment(nextAtt);

      const message: RoomMessageRecord = {
        id: crypto.randomUUID(),
        senderId: att.clientId,
        senderNick: att.nick,
        text,
        timestamp: now,
      };

      const inserted = this.ctx.storage.sql
        .exec<{ seq: number }>(
          "INSERT INTO room_messages (msg_id, sender_id, sender_nick, body, created_at) VALUES (?, ?, ?, ?, ?) RETURNING seq",
          message.id,
          message.senderId,
          message.senderNick,
          message.text,
          message.timestamp
        )
        .toArray()[0];

      if (inserted && inserted.seq > MAX_HISTORY_MESSAGES && inserted.seq % HISTORY_PRUNE_INTERVAL === 0) {
        this.ctx.storage.sql.exec(
          `DELETE FROM room_messages WHERE seq < (
            SELECT seq FROM room_messages ORDER BY seq DESC LIMIT 1 OFFSET ?
          )`,
          MAX_HISTORY_MESSAGES - 1
        );
      }

      this.broadcast({
        t: "room:msg",
        message,
      });
    }
  }

  async webSocketClose(socket: WebSocket, code: number): Promise<void> {
    await this.handleLeave(socket, code === 4001);
  }

  async webSocketError(socket: WebSocket): Promise<void> {
    await this.handleLeave(socket, false);
  }

  private async handleLeave(socket: WebSocket, wasReplaced: boolean): Promise<void> {
    const att = this.getAttachment(socket);
    if (!att) return;

    const stillPresent = this.hasClientOtherSocket(att.clientId, socket);
    if (wasReplaced || stillPresent) {
      return;
    }

    const onlineCount = this.countUniqueUsers(socket);
    this.broadcast(
      {
        t: "room:presence",
        onlineCount,
        event: { kind: "leave", nick: att.nick, timestamp: Date.now() },
      },
      socket
    );

    this.ctx.waitUntil(this.syncDirectoryCount(att.roomId, onlineCount));
  }
}
