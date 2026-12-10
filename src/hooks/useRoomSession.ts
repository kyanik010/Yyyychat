import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatRoomDefinition } from "../../shared/rooms";

export interface RoomChatItem {
  id: string;
  kind: "message" | "notice";
  senderId?: string;
  senderNick?: string;
  text: string;
  timestamp: number;
}

export type RoomSocketStatus = "idle" | "connecting" | "connected" | "reconnecting" | "closed";

export interface UseRoomSessionResult {
  room: ChatRoomDefinition | null;
  status: RoomSocketStatus;
  items: RoomChatItem[];
  onlineCount: number;
  selfId: string;
  selfNick: string;
  errorHint: string | null;
  joinRoom: (room: ChatRoomDefinition, nickname?: string) => void;
  leaveRoom: () => void;
  sendMessage: (text: string) => boolean;
  updateNickname: (nick: string) => void;
}

function getOrCreateClientId(): string {
  const key = "sodfa_room_client_id";
  try {
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `c_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(key, generated);
    return generated;
  } catch {
    return `c_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function getSavedRoomNickname(): string {
  try {
    return sessionStorage.getItem("sodfa_room_nick") || "عضو صُدفة";
  } catch {
    return "عضو صُدفة";
  }
}

export function saveRoomNickname(nick: string): void {
  try {
    sessionStorage.setItem("sodfa_room_nick", nick);
  } catch {
    // Ignore storage errors
  }
}

const MAX_RECONNECT_ATTEMPTS = 6;

export function useRoomSession(): UseRoomSessionResult {
  const [room, setRoom] = useState<ChatRoomDefinition | null>(null);
  const [status, setStatus] = useState<RoomSocketStatus>("idle");
  const [items, setItems] = useState<RoomChatItem[]>([]);
  const [onlineCount, setOnlineCount] = useState(0);
  const [selfId, setSelfId] = useState(() => getOrCreateClientId());
  const [selfNick, setSelfNick] = useState(() => getSavedRoomNickname());
  const [errorHint, setErrorHint] = useState<string | null>(null);

  const socketRef = useRef<WebSocket | null>(null);
  const activeRoomRef = useRef<ChatRoomDefinition | null>(null);
  const nickRef = useRef<string>(selfNick);
  const manualLeaveRef = useRef(false);
  const destroyedRef = useRef(false);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const errorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const showError = useCallback((msg: string) => {
    setErrorHint(msg);
    if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
    errorTimerRef.current = setTimeout(() => {
      setErrorHint(null);
      errorTimerRef.current = null;
    }, 4500);
  }, []);

  const closeSocket = useCallback(() => {
    const socket = socketRef.current;
    if (socket) {
      socketRef.current = null;
      try {
        socket.close(1000, "Leave room");
      } catch {
        // Ignore close error
      }
    }
  }, []);

  const connectToRoom = useCallback(
    (targetRoom: ChatRoomDefinition, nick: string, isRetry: boolean) => {
      if (destroyedRef.current) return;
      closeSocket();
      clearTimers();

      const clientId = getOrCreateClientId();
      setSelfId(clientId);
      setStatus(isRetry ? "reconnecting" : "connecting");
      if (!isRetry) {
        setItems([]);
        setOnlineCount(0);
        setErrorHint(null);
      }

      const url = new URL(`/ws/room/${targetRoom.id}`, window.location.origin);
      url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
      url.searchParams.set("clientId", clientId);
      url.searchParams.set("nick", nick);

      const socket = new WebSocket(url.toString());
      socketRef.current = socket;

      socket.onopen = () => {
        if (socketRef.current !== socket || destroyedRef.current) return;
        reconnectAttemptRef.current = 0;
        setStatus("connected");
      };

      socket.onmessage = (event) => {
        if (socketRef.current !== socket || destroyedRef.current) return;
        if (typeof event.data !== "string") return;

        let payload: Record<string, unknown>;
        try {
          payload = JSON.parse(event.data) as Record<string, unknown>;
        } catch {
          return;
        }

        if (payload.t === "room:init") {
          if (typeof payload.onlineCount === "number") setOnlineCount(payload.onlineCount);
          if (typeof payload.selfId === "string") setSelfId(payload.selfId);
          if (typeof payload.selfNick === "string") {
            setSelfNick(payload.selfNick);
            nickRef.current = payload.selfNick;
          }
          if (Array.isArray(payload.history)) {
            const historyItems: RoomChatItem[] = payload.history
              .filter(
                (entry): entry is Record<string, unknown> =>
                  Boolean(entry && typeof entry === "object")
              )
              .map((entry) => ({
                id: String(entry.id || ""),
                kind: "message" as const,
                senderId: String(entry.senderId || ""),
                senderNick: String(entry.senderNick || "عضو صُدفة"),
                text: String(entry.text || ""),
                timestamp: typeof entry.timestamp === "number" ? entry.timestamp : Date.now(),
              }))
              .filter((entry) => entry.id && entry.text);

            setItems((prev) => {
              const seen = new Set(historyItems.map((h) => h.id));
              const extraNotices = prev.filter((item) => item.kind === "notice" && !seen.has(item.id));
              return [...historyItems, ...extraNotices].sort((a, b) => a.timestamp - b.timestamp);
            });
          }
          return;
        }

        if (payload.t === "room:msg" && payload.message && typeof payload.message === "object") {
          const msg = payload.message as Record<string, unknown>;
          const id = String(msg.id || "");
          const text = String(msg.text || "");
          if (!id || !text) return;
          const entry: RoomChatItem = {
            id,
            kind: "message",
            senderId: String(msg.senderId || ""),
            senderNick: String(msg.senderNick || "عضو صُدفة"),
            text,
            timestamp: typeof msg.timestamp === "number" ? msg.timestamp : Date.now(),
          };
          setItems((prev) => {
            if (prev.some((existing) => existing.id === entry.id)) return prev;
            const next = [...prev, entry];
            return next.length > 250 ? next.slice(next.length - 250) : next;
          });
          return;
        }

        if (payload.t === "room:presence") {
          if (typeof payload.onlineCount === "number") {
            setOnlineCount(payload.onlineCount);
          }
          if (payload.event && typeof payload.event === "object") {
            const ev = payload.event as { kind?: unknown; nick?: unknown; timestamp?: unknown };
            if ((ev.kind === "join" || ev.kind === "leave") && typeof ev.nick === "string") {
              const ts = typeof ev.timestamp === "number" ? ev.timestamp : Date.now();
              const text =
                ev.kind === "join"
                  ? `انضم ${ev.nick} إلى الغرفة`
                  : `غادر ${ev.nick} الغرفة`;
              const notice: RoomChatItem = {
                id: `notice_${ev.kind}_${ts}_${ev.nick}`,
                kind: "notice",
                text,
                timestamp: ts,
              };
              setItems((prev) => {
                const next = [...prev, notice];
                return next.length > 250 ? next.slice(next.length - 250) : next;
              });
            }
          }
          return;
        }

        if (payload.t === "room:nick_updated" && typeof payload.nick === "string") {
          setSelfNick(payload.nick);
          nickRef.current = payload.nick;
          saveRoomNickname(payload.nick);
          return;
        }

        if (payload.t === "room:error" && typeof payload.message === "string") {
          showError(payload.message);
        }
      };

      socket.onclose = (ev) => {
        if (socketRef.current !== socket || destroyedRef.current) return;
        socketRef.current = null;
        clearTimers();
        if (manualLeaveRef.current || ev.code === 4001 || ev.code === 4003 || ev.code === 1008) {
          setStatus("closed");
          return;
        }
        const currentRoom = activeRoomRef.current;
        if (!currentRoom) {
          setStatus("closed");
          return;
        }
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          setStatus("reconnecting");
          return;
        }
        const attempt = reconnectAttemptRef.current;
        if (attempt >= MAX_RECONNECT_ATTEMPTS) {
          setStatus("closed");
          showError("تعذّرت إعادة الاتصال بالغرفة تلقائياً. يرجى المحاولة لاحقاً.");
          return;
        }
        reconnectAttemptRef.current += 1;
        const delay = Math.min(1000 * Math.pow(2, attempt), 10_000);
        setStatus("reconnecting");
        reconnectTimerRef.current = setTimeout(() => {
          if (!manualLeaveRef.current && activeRoomRef.current) {
            connectToRoom(activeRoomRef.current, nickRef.current, true);
          }
        }, delay);
      };

      socket.onerror = () => {
        // Handled cleanly via onclose reconnection flow
      };
    },
    [clearTimers, closeSocket, showError]
  );

  const joinRoom = useCallback(
    (targetRoom: ChatRoomDefinition, nickname?: string) => {
      const cleanNick = (nickname ?? nickRef.current).trim().slice(0, 24) || "عضو صُدفة";
      saveRoomNickname(cleanNick);
      setSelfNick(cleanNick);
      nickRef.current = cleanNick;
      manualLeaveRef.current = false;
      reconnectAttemptRef.current = 0;
      activeRoomRef.current = targetRoom;
      setRoom(targetRoom);
      connectToRoom(targetRoom, cleanNick, false);
    },
    [connectToRoom]
  );

  const leaveRoom = useCallback(() => {
    manualLeaveRef.current = true;
    activeRoomRef.current = null;
    clearTimers();
    closeSocket();
    setRoom(null);
    setStatus("idle");
    setItems([]);
    setOnlineCount(0);
    setErrorHint(null);
  }, [clearTimers, closeSocket]);

  const sendMessage = useCallback((rawText: string): boolean => {
    const trimmed = rawText.trim().slice(0, 500);
    const socket = socketRef.current;
    if (!trimmed || !socket || socket.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify({ t: "room:msg", m: trimmed }));
    return true;
  }, []);

  const updateNickname = useCallback(
    (rawNick: string) => {
      const clean = rawNick.trim().slice(0, 24);
      if (clean.length < 2) {
        showError("يجب أن يكون اللقب من حرفين على الأقل.");
        return;
      }
      saveRoomNickname(clean);
      setSelfNick(clean);
      nickRef.current = clean;
      const socket = socketRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ t: "room:nick", nick: clean }));
      }
    },
    [showError]
  );

  useEffect(() => {
    destroyedRef.current = false;
    const handleOnline = () => {
      if (
        !destroyedRef.current &&
        !manualLeaveRef.current &&
        activeRoomRef.current &&
        !socketRef.current
      ) {
        reconnectAttemptRef.current = 0;
        connectToRoom(activeRoomRef.current, nickRef.current, true);
      }
    };
    window.addEventListener("online", handleOnline);
    return () => {
      destroyedRef.current = true;
      window.removeEventListener("online", handleOnline);
      clearTimers();
      closeSocket();
      if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
    };
  }, [clearTimers, closeSocket, connectToRoom]);

  return {
    room,
    status,
    items,
    onlineCount,
    selfId,
    selfNick,
    errorHint,
    joinRoom,
    leaveRoom,
    sendMessage,
    updateNickname,
  };
}
