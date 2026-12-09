import { DurableObject } from "cloudflare:workers";
import {
  buildCookieHeader,
  clearCookieHeader,
  getClientIp,
  jsonResponse,
  parseCookies,
  sanitizeMultiLine,
  sha256Bytes,
  sha256Hex,
  signToken,
  timingSafeEqualBytes,
  verifyToken,
} from "./security";

const CONV_COOKIE = "sodfa_conv";
const ADMIN_COOKIE = "sodfa_admin";
const CONV_TTL_SECONDS = 90 * 24 * 60 * 60;
const ADMIN_SESSION_TTL_SECONDS = 12 * 60 * 60;
const LOGIN_MAX_FAILURES = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const FEEDBACK_RATE_WINDOW_MS = 10 * 60 * 1000;
const FEEDBACK_RATE_MAX = 8;

type FeedbackCategory = "suggestion" | "note" | "complaint";

interface ConvTokenPayload {
  tid: string;
  iat: number;
  v: 1;
}

interface AdminTokenPayload {
  role: "admin";
  sid: string;
  exp: number;
}

type ThreadRow = {
  id: string;
  category: FeedbackCategory;
  status: "open" | "replied";
  unread_by_admin: number;
  unread_by_user: number;
  created_at: number;
  updated_at: number;
  last_message_preview: string;
  last_sender: "user" | "admin";
};

type MessageRow = {
  id: string;
  thread_id: string;
  sender: "user" | "admin";
  body: string;
  created_at: number;
};

type InboxSocketAttachment =
  | { role: "user"; threadId: string }
  | { role: "admin"; sid: string };

export class AdminInbox extends DurableObject<Env> {
  private schemaReady = false;
  private cachedSecret: string | null = null;

  private ensureSchema(): void {
    if (this.schemaReady) return;
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS kv_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS threads (
        id TEXT PRIMARY KEY,
        category TEXT NOT NULL,
        status TEXT NOT NULL,
        unread_by_admin INTEGER NOT NULL DEFAULT 1,
        unread_by_user INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        last_message_preview TEXT NOT NULL,
        last_sender TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        thread_id TEXT NOT NULL,
        sender TEXT NOT NULL,
        body TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_messages_thread_created ON messages (thread_id, created_at);
      CREATE TABLE IF NOT EXISTS admin_sessions (
        sid TEXT PRIMARY KEY,
        expires_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS login_attempts (
        ip_hash TEXT PRIMARY KEY,
        count INTEGER NOT NULL,
        reset_at INTEGER NOT NULL,
        locked_until INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS feedback_rate_limits (
        ip_hash TEXT PRIMARY KEY,
        count INTEGER NOT NULL,
        reset_at INTEGER NOT NULL
      );
    `);
    this.schemaReady = true;
  }

  private getSigningSecret(): string {
    const envSecret = this.env.SESSION_SECRET?.trim();
    if (envSecret) return envSecret;
    if (this.cachedSecret) return this.cachedSecret;

    const row = this.ctx.storage.sql
      .exec<{ value: string }>("SELECT value FROM kv_meta WHERE key = 'hmac_secret'")
      .toArray()[0];
    if (row?.value) {
      this.cachedSecret = row.value;
      return row.value;
    }

    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);
    let hex = "";
    for (const b of randomBytes) hex += b.toString(16).padStart(2, "0");
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO kv_meta (key, value) VALUES ('hmac_secret', ?)",
      hex
    );
    this.cachedSecret = hex;
    return hex;
  }

  private getAdminPassword(): string | null {
    const pw = this.env.ADMIN_PASSWORD?.trim();
    return pw && pw.length > 0 ? pw : null;
  }

  private getAttachment(socket: WebSocket): InboxSocketAttachment | null {
    try {
      return socket.deserializeAttachment() as InboxSocketAttachment;
    } catch {
      return null;
    }
  }

  private sendSocket(socket: WebSocket, payload: Record<string, unknown>): void {
    try {
      socket.send(JSON.stringify(payload));
    } catch {
      // Ignore closed socket
    }
  }

  private getUnreadAdminCount(): number {
    const row = this.ctx.storage.sql
      .exec<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM threads WHERE unread_by_admin = 1")
      .toArray()[0];
    return row?.cnt ?? 0;
  }

  private getUnrepliedCount(): number {
    const row = this.ctx.storage.sql
      .exec<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM threads WHERE status != 'replied'")
      .toArray()[0];
    return row?.cnt ?? 0;
  }

  private formatThread(row: ThreadRow) {
    return {
      id: row.id,
      category: row.category,
      status: row.status,
      unreadByAdmin: row.unread_by_admin === 1,
      unreadByUser: row.unread_by_user,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      lastMessagePreview: row.last_message_preview,
      lastSender: row.last_sender,
    };
  }

  private formatMessage(row: MessageRow) {
    return {
      id: row.id,
      threadId: row.thread_id,
      sender: row.sender,
      body: row.body,
      createdAt: row.created_at,
    };
  }

  private notifyAdmins(payload: Record<string, unknown>): void {
    for (const socket of this.ctx.getWebSockets()) {
      const att = this.getAttachment(socket);
      if (att?.role === "admin") {
        this.sendSocket(socket, payload);
      }
    }
  }

  private notifyUser(threadId: string, payload: Record<string, unknown>): void {
    for (const socket of this.ctx.getWebSockets()) {
      const att = this.getAttachment(socket);
      if (att?.role === "user" && att.threadId === threadId) {
        this.sendSocket(socket, payload);
      }
    }
  }

  private async verifyUserThread(request: Request): Promise<string | null> {
    const cookies = parseCookies(request);
    const token = cookies[CONV_COOKIE];
    if (!token) return null;
    const payload = await verifyToken<ConvTokenPayload>(token, this.getSigningSecret());
    if (!payload || typeof payload.tid !== "string" || !payload.tid) return null;
    const exists = this.ctx.storage.sql
      .exec<{ id: string }>("SELECT id FROM threads WHERE id = ?", payload.tid)
      .toArray()[0];
    return exists ? exists.id : null;
  }

  private async verifyAdminSession(request: Request): Promise<string | null> {
    if (!this.getAdminPassword()) return null;
    const cookies = parseCookies(request);
    const token = cookies[ADMIN_COOKIE];
    if (!token) return null;
    const payload = await verifyToken<AdminTokenPayload>(token, this.getSigningSecret());
    if (
      !payload ||
      payload.role !== "admin" ||
      typeof payload.sid !== "string" ||
      typeof payload.exp !== "number" ||
      payload.exp < Date.now()
    ) {
      return null;
    }
    const row = this.ctx.storage.sql
      .exec<{ sid: string; expires_at: number }>(
        "SELECT sid, expires_at FROM admin_sessions WHERE sid = ?",
        payload.sid
      )
      .toArray()[0];
    if (!row || row.expires_at < Date.now()) {
      if (row) {
        this.ctx.storage.sql.exec("DELETE FROM admin_sessions WHERE sid = ?", payload.sid);
      }
      return null;
    }
    return row.sid;
  }

  private async checkFeedbackRateLimit(request: Request): Promise<boolean> {
    const ipHash = await sha256Hex("fb:" + getClientIp(request));
    const now = Date.now();
    const row = this.ctx.storage.sql
      .exec<{ count: number; reset_at: number }>(
        "SELECT count, reset_at FROM feedback_rate_limits WHERE ip_hash = ?",
        ipHash
      )
      .toArray()[0];

    if (!row || row.reset_at < now) {
      this.ctx.storage.sql.exec(
        "INSERT OR REPLACE INTO feedback_rate_limits (ip_hash, count, reset_at) VALUES (?, 1, ?)",
        ipHash,
        now + FEEDBACK_RATE_WINDOW_MS
      );
      return true;
    }
    if (row.count >= FEEDBACK_RATE_MAX) return false;
    this.ctx.storage.sql.exec(
      "UPDATE feedback_rate_limits SET count = count + 1 WHERE ip_hash = ?",
      ipHash
    );
    return true;
  }

  async fetch(request: Request): Promise<Response> {
    this.ensureSchema();
    const url = new URL(request.url);

    // Real-time WebSockets for notifications
    if (url.pathname === "/ws/inbox/user") {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return new Response("WebSocket upgrade required", { status: 426 });
      }
      const threadId = await this.verifyUserThread(request);
      if (!threadId) return new Response("No active feedback thread", { status: 401 });

      const thread = this.ctx.storage.sql
        .exec<ThreadRow>("SELECT * FROM threads WHERE id = ?", threadId)
        .toArray()[0];

      const pair = new WebSocketPair();
      const [client, server] = [pair[0], pair[1]];
      server.serializeAttachment({ role: "user", threadId } satisfies InboxSocketAttachment);
      this.ctx.acceptWebSocket(server);
      this.sendSocket(server, {
        t: "inbox:status",
        threadId,
        unreadReplies: thread?.unread_by_user ?? 0,
      });
      return new Response(null, { status: 101, webSocket: client });
    }

    if (url.pathname === "/ws/inbox/admin") {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return new Response("WebSocket upgrade required", { status: 426 });
      }
      const sid = await this.verifyAdminSession(request);
      if (!sid) return new Response("Unauthorized", { status: 401 });

      const pair = new WebSocketPair();
      const [client, server] = [pair[0], pair[1]];
      server.serializeAttachment({ role: "admin", sid } satisfies InboxSocketAttachment);
      this.ctx.acceptWebSocket(server);
      this.sendSocket(server, {
        t: "admin:unread",
        unreadCount: this.getUnreadAdminCount(),
        unrepliedCount: this.getUnrepliedCount(),
      });
      return new Response(null, { status: 101, webSocket: client });
    }

    // User Feedback Thread APIs
    if (url.pathname === "/api/feedback/thread" && request.method === "GET") {
      const threadId = await this.verifyUserThread(request);
      if (!threadId) {
        return jsonResponse({
          ok: true,
          hasThread: false,
          thread: null,
          messages: [],
          unreadReplies: 0,
        });
      }

      const markRead = url.searchParams.get("markRead") === "1";
      if (markRead) {
        this.ctx.storage.sql.exec("UPDATE threads SET unread_by_user = 0 WHERE id = ?", threadId);
      }

      const thread = this.ctx.storage.sql
        .exec<ThreadRow>("SELECT * FROM threads WHERE id = ?", threadId)
        .toArray()[0];
      const msgs = this.ctx.storage.sql
        .exec<MessageRow>(
          "SELECT * FROM messages WHERE thread_id = ? ORDER BY created_at ASC",
          threadId
        )
        .toArray();

      return jsonResponse({
        ok: true,
        hasThread: Boolean(thread),
        thread: thread ? this.formatThread(thread) : null,
        messages: msgs.map((m) => this.formatMessage(m)),
        unreadReplies: thread?.unread_by_user ?? 0,
      });
    }

    if (url.pathname === "/api/feedback/messages" && request.method === "POST") {
      const allowed = await this.checkFeedbackRateLimit(request);
      if (!allowed) {
        return jsonResponse(
          { ok: false, error: "rate_limited", message: "تم إرسال عدة رسائل خلال وقت قصير. يُرجى المحاولة لاحقاً." },
          429
        );
      }

      let body: { category?: unknown; message?: unknown };
      try {
        body = (await request.json()) as { category?: unknown; message?: unknown };
      } catch {
        return jsonResponse({ ok: false, error: "invalid_json" }, 400);
      }

      const rawCategory = typeof body.category === "string" ? body.category : "suggestion";
      const category: FeedbackCategory =
        rawCategory === "note" || rawCategory === "complaint" ? rawCategory : "suggestion";
      const cleanMessage =
        typeof body.message === "string" ? sanitizeMultiLine(body.message, 2000) : "";
      if (cleanMessage.length < 2) {
        return jsonResponse(
          { ok: false, error: "invalid_message", message: "يُرجى كتابة رسالة واضحة قبل الإرسال." },
          400
        );
      }

      const now = Date.now();
      const preview = cleanMessage.replace(/\s+/g, " ").slice(0, 120);
      let threadId = await this.verifyUserThread(request);
      let newCookie: string | undefined;

      if (!threadId) {
        threadId = crypto.randomUUID();
        this.ctx.storage.sql.exec(
          `INSERT INTO threads (id, category, status, unread_by_admin, unread_by_user, created_at, updated_at, last_message_preview, last_sender)
           VALUES (?, ?, 'open', 1, 0, ?, ?, ?, 'user')`,
          threadId,
          category,
          now,
          now,
          preview
        );
        const signed = await signToken(
          { tid: threadId, iat: now, v: 1 } satisfies ConvTokenPayload,
          this.getSigningSecret()
        );
        newCookie = buildCookieHeader(CONV_COOKIE, signed, request, CONV_TTL_SECONDS);
      } else {
        this.ctx.storage.sql.exec(
          `UPDATE threads
           SET status = 'open', unread_by_admin = 1, unread_by_user = 0, updated_at = ?, last_message_preview = ?, last_sender = 'user'
           WHERE id = ?`,
          now,
          preview,
          threadId
        );
      }

      const msgId = crypto.randomUUID();
      this.ctx.storage.sql.exec(
        "INSERT INTO messages (id, thread_id, sender, body, created_at) VALUES (?, ?, 'user', ?, ?)",
        msgId,
        threadId,
        cleanMessage,
        now
      );

      const threadRow = this.ctx.storage.sql
        .exec<ThreadRow>("SELECT * FROM threads WHERE id = ?", threadId)
        .toArray()[0];
      const msgs = this.ctx.storage.sql
        .exec<MessageRow>(
          "SELECT * FROM messages WHERE thread_id = ? ORDER BY created_at ASC",
          threadId
        )
        .toArray();
      const newMsg = msgs.find((m) => m.id === msgId);

      const formattedThread = this.formatThread(threadRow);
      this.notifyAdmins({
        t: "admin:new_message",
        unreadCount: this.getUnreadAdminCount(),
        unrepliedCount: this.getUnrepliedCount(),
        thread: formattedThread,
        message: newMsg ? this.formatMessage(newMsg) : null,
      });

      return jsonResponse(
        {
          ok: true,
          thread: formattedThread,
          messages: msgs.map((m) => this.formatMessage(m)),
        },
        200,
        newCookie ? { "Set-Cookie": newCookie } : undefined
      );
    }

    // Admin Auth APIs
    if (url.pathname === "/api/admin/session" && request.method === "GET") {
      const configured = Boolean(this.getAdminPassword());
      const sid = configured ? await this.verifyAdminSession(request) : null;
      return jsonResponse({
        ok: true,
        configured,
        authenticated: Boolean(sid),
      });
    }

    if (url.pathname === "/api/admin/login" && request.method === "POST") {
      const adminPassword = this.getAdminPassword();
      if (!adminPassword) {
        return jsonResponse(
          {
            ok: false,
            error: "admin_not_configured",
            message: "لم يتم ضبط كلمة مرور المدير (ADMIN_PASSWORD) على الخادم بعد.",
          },
          503
        );
      }

      const ipHash = await sha256Hex("login:" + getClientIp(request));
      const now = Date.now();
      const attempt = this.ctx.storage.sql
        .exec<{ count: number; reset_at: number; locked_until: number }>(
          "SELECT count, reset_at, locked_until FROM login_attempts WHERE ip_hash = ?",
          ipHash
        )
        .toArray()[0];

      if (attempt && attempt.locked_until > now) {
        const retryAfterSeconds = Math.ceil((attempt.locked_until - now) / 1000);
        return jsonResponse(
          {
            ok: false,
            error: "too_many_attempts",
            retryAfterSeconds,
            message: `تم تجاوز عدد المحاولات المسموح به. أعد المحاولة بعد ${retryAfterSeconds} ثانية.`,
          },
          429
        );
      }

      let body: { password?: unknown };
      try {
        body = (await request.json()) as { password?: unknown };
      } catch {
        return jsonResponse({ ok: false, error: "invalid_json" }, 400);
      }

      const submitted = typeof body.password === "string" ? body.password : "";
      const [submittedDigest, expectedDigest] = await Promise.all([
        sha256Bytes(submitted),
        sha256Bytes(adminPassword),
      ]);
      const valid = submitted.length > 0 && timingSafeEqualBytes(submittedDigest, expectedDigest);

      if (!valid) {
        const nextCount = !attempt || attempt.reset_at < now ? 1 : attempt.count + 1;
        const resetAt = !attempt || attempt.reset_at < now ? now + LOGIN_WINDOW_MS : attempt.reset_at;
        const lockedUntil = nextCount >= LOGIN_MAX_FAILURES ? now + LOGIN_WINDOW_MS : 0;
        this.ctx.storage.sql.exec(
          "INSERT OR REPLACE INTO login_attempts (ip_hash, count, reset_at, locked_until) VALUES (?, ?, ?, ?)",
          ipHash,
          nextCount,
          resetAt,
          lockedUntil
        );
        if (lockedUntil > 0) {
          return jsonResponse(
            {
              ok: false,
              error: "too_many_attempts",
              retryAfterSeconds: Math.ceil(LOGIN_WINDOW_MS / 1000),
              message: "تم قفل تسجيل الدخول مؤقتاً بسبب تكرار المحاولات الخاطئة.",
            },
            429
          );
        }
        return jsonResponse(
          { ok: false, error: "invalid_credentials", message: "كلمة المرور غير صحيحة." },
          401
        );
      }

      // Reset attempts and purge expired sessions
      this.ctx.storage.sql.exec("DELETE FROM login_attempts WHERE ip_hash = ?", ipHash);
      this.ctx.storage.sql.exec("DELETE FROM admin_sessions WHERE expires_at < ?", now);

      const sid = crypto.randomUUID();
      const exp = now + ADMIN_SESSION_TTL_SECONDS * 1000;
      this.ctx.storage.sql.exec(
        "INSERT INTO admin_sessions (sid, expires_at) VALUES (?, ?)",
        sid,
        exp
      );
      const token = await signToken(
        { role: "admin", sid, exp } satisfies AdminTokenPayload,
        this.getSigningSecret()
      );
      const cookie = buildCookieHeader(ADMIN_COOKIE, token, request, ADMIN_SESSION_TTL_SECONDS);
      return jsonResponse(
        { ok: true, authenticated: true },
        200,
        { "Set-Cookie": cookie }
      );
    }

    if (url.pathname === "/api/admin/logout" && request.method === "POST") {
      const sid = await this.verifyAdminSession(request);
      if (sid) {
        this.ctx.storage.sql.exec("DELETE FROM admin_sessions WHERE sid = ?", sid);
      }
      return jsonResponse(
        { ok: true },
        200,
        { "Set-Cookie": clearCookieHeader(ADMIN_COOKIE, request) }
      );
    }

    // Protected Admin Inbox APIs
    if (url.pathname.startsWith("/api/admin/")) {
      const sid = await this.verifyAdminSession(request);
      if (!sid) {
        return jsonResponse({ ok: false, error: "unauthorized" }, 401);
      }

      if (url.pathname === "/api/admin/threads" && request.method === "GET") {
        const rows = this.ctx.storage.sql
          .exec<ThreadRow>("SELECT * FROM threads ORDER BY updated_at DESC")
          .toArray();
        return jsonResponse({
          ok: true,
          unreadCount: this.getUnreadAdminCount(),
          unrepliedCount: this.getUnrepliedCount(),
          threads: rows.map((r) => this.formatThread(r)),
        });
      }

      const threadMatch = url.pathname.match(/^\/api\/admin\/threads\/([a-zA-Z0-9-]+)$/);
      if (threadMatch && request.method === "GET") {
        const threadId = threadMatch[1];
        const row = this.ctx.storage.sql
          .exec<ThreadRow>("SELECT * FROM threads WHERE id = ?", threadId)
          .toArray()[0];
        if (!row) return jsonResponse({ ok: false, error: "not_found" }, 404);

        const peek = url.searchParams.get("peek") === "1";
        if (!peek && row.unread_by_admin === 1) {
          this.ctx.storage.sql.exec("UPDATE threads SET unread_by_admin = 0 WHERE id = ?", threadId);
          row.unread_by_admin = 0;
          this.notifyAdmins({
            t: "admin:unread",
            unreadCount: this.getUnreadAdminCount(),
            unrepliedCount: this.getUnrepliedCount(),
          });
        }

        const msgs = this.ctx.storage.sql
          .exec<MessageRow>(
            "SELECT * FROM messages WHERE thread_id = ? ORDER BY created_at ASC",
            threadId
          )
          .toArray();

        return jsonResponse({
          ok: true,
          thread: this.formatThread(row),
          messages: msgs.map((m) => this.formatMessage(m)),
          unreadCount: this.getUnreadAdminCount(),
          unrepliedCount: this.getUnrepliedCount(),
        });
      }

      const readMatch = url.pathname.match(/^\/api\/admin\/threads\/([a-zA-Z0-9-]+)\/read$/);
      if (readMatch && request.method === "PATCH") {
        const threadId = readMatch[1];
        let body: { unread?: unknown };
        try {
          body = (await request.json()) as { unread?: unknown };
        } catch {
          return jsonResponse({ ok: false, error: "invalid_json" }, 400);
        }

        const unreadVal = body.unread === true ? 1 : 0;
        const existing = this.ctx.storage.sql
          .exec<ThreadRow>("SELECT * FROM threads WHERE id = ?", threadId)
          .toArray()[0];
        if (!existing) return jsonResponse({ ok: false, error: "not_found" }, 404);

        this.ctx.storage.sql.exec(
          "UPDATE threads SET unread_by_admin = ? WHERE id = ?",
          unreadVal,
          threadId
        );
        existing.unread_by_admin = unreadVal;
        const unreadCount = this.getUnreadAdminCount();
        const unrepliedCount = this.getUnrepliedCount();
        this.notifyAdmins({ t: "admin:unread", unreadCount, unrepliedCount });
        return jsonResponse({
          ok: true,
          thread: this.formatThread(existing),
          unreadCount,
          unrepliedCount,
        });
      }

      const replyMatch = url.pathname.match(/^\/api\/admin\/threads\/([a-zA-Z0-9-]+)\/reply$/);
      if (replyMatch && request.method === "POST") {
        const threadId = replyMatch[1];
        const existing = this.ctx.storage.sql
          .exec<ThreadRow>("SELECT * FROM threads WHERE id = ?", threadId)
          .toArray()[0];
        if (!existing) return jsonResponse({ ok: false, error: "not_found" }, 404);

        let body: { message?: unknown };
        try {
          body = (await request.json()) as { message?: unknown };
        } catch {
          return jsonResponse({ ok: false, error: "invalid_json" }, 400);
        }

        const cleanReply =
          typeof body.message === "string" ? sanitizeMultiLine(body.message, 2000) : "";
        if (!cleanReply) {
          return jsonResponse(
            { ok: false, error: "invalid_message", message: "لا يمكن إرسال رد فارغ." },
            400
          );
        }

        const now = Date.now();
        const msgId = crypto.randomUUID();
        const preview = cleanReply.replace(/\s+/g, " ").slice(0, 120);

        this.ctx.storage.sql.exec(
          "INSERT INTO messages (id, thread_id, sender, body, created_at) VALUES (?, ?, 'admin', ?, ?)",
          msgId,
          threadId,
          cleanReply,
          now
        );
        this.ctx.storage.sql.exec(
          `UPDATE threads
           SET status = 'replied', unread_by_admin = 0, unread_by_user = unread_by_user + 1, updated_at = ?, last_message_preview = ?, last_sender = 'admin'
           WHERE id = ?`,
          now,
          preview,
          threadId
        );

        const updatedThread = this.ctx.storage.sql
          .exec<ThreadRow>("SELECT * FROM threads WHERE id = ?", threadId)
          .toArray()[0];
        const msgs = this.ctx.storage.sql
          .exec<MessageRow>(
            "SELECT * FROM messages WHERE thread_id = ? ORDER BY created_at ASC",
            threadId
          )
          .toArray();
        const newMsg = msgs.find((m) => m.id === msgId);

        this.notifyUser(threadId, {
          t: "inbox:reply",
          threadId,
          unreadReplies: updatedThread.unread_by_user,
          message: newMsg ? this.formatMessage(newMsg) : null,
        });

        const unreadCount = this.getUnreadAdminCount();
        const unrepliedCount = this.getUnrepliedCount();
        this.notifyAdmins({ t: "admin:unread", unreadCount, unrepliedCount });

        return jsonResponse({
          ok: true,
          thread: this.formatThread(updatedThread),
          messages: msgs.map((m) => this.formatMessage(m)),
          unreadCount,
          unrepliedCount,
        });
      }
    }

    return new Response("Not found", { status: 404 });
  }

  async webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw === "string" && raw === '{"t":"ping"}') {
      this.sendSocket(socket, { t: "pong" });
    }
  }
}
