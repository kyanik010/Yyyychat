import { DurableObject } from "cloudflare:workers";
import { ALL_CHAT_ROOMS, isValidChatRoomId } from "../shared/rooms";
import { jsonResponse } from "./security";

export class RoomDirectory extends DurableObject<Env> {
  private initialized = false;
  private counts = new Map<string, number>();

  private ensureInit(): void {
    if (this.initialized) return;
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS room_counts (
        room_id TEXT PRIMARY KEY,
        online_count INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL
      )
    `);
    const rows = this.ctx.storage.sql
      .exec<{ room_id: string; online_count: number }>(
        "SELECT room_id, online_count FROM room_counts"
      )
      .toArray();
    for (const row of rows) {
      if (isValidChatRoomId(row.room_id)) {
        this.counts.set(row.room_id, Math.max(0, row.online_count));
      }
    }
    this.initialized = true;
  }

  async fetch(request: Request): Promise<Response> {
    this.ensureInit();
    const url = new URL(request.url);

    if (url.pathname === "/internal/rooms/update" && request.method === "POST") {
      try {
        const body = (await request.json()) as { roomId?: unknown; count?: unknown };
        if (typeof body.roomId === "string" && isValidChatRoomId(body.roomId) && typeof body.count === "number") {
          const safeCount = Math.max(0, Math.floor(body.count));
          const prevCount = this.counts.get(body.roomId);
          if (prevCount === safeCount || (prevCount === undefined && safeCount === 0)) {
            return jsonResponse({ ok: true, unchanged: true });
          }
          this.counts.set(body.roomId, safeCount);
          this.ctx.storage.sql.exec(
            "INSERT INTO room_counts (room_id, online_count, updated_at) VALUES (?, ?, ?) ON CONFLICT(room_id) DO UPDATE SET online_count = excluded.online_count, updated_at = excluded.updated_at",
            body.roomId,
            safeCount,
            Date.now()
          );
        }
      } catch {
        return jsonResponse({ ok: false }, 400);
      }
      return jsonResponse({ ok: true });
    }

    if (url.pathname === "/api/rooms/stats" && request.method === "GET") {
      const countsObj: Record<string, number> = {};
      for (const room of ALL_CHAT_ROOMS) {
        countsObj[room.id] = this.counts.get(room.id) ?? 0;
      }
      return jsonResponse({ ok: true, counts: countsObj });
    }

    return new Response("Not found", { status: 404 });
  }
}
