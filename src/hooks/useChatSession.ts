import { useCallback, useEffect, useRef, useState } from "react";
import {
  buildWebSocketUrl,
  formatMessageTime,
  MAX_MESSAGE_LENGTH,
  MAX_MESSAGES,
  parseServerCountry,
  PEER_TYPING_HIDE_MS,
  TYPING_IDLE_MS,
  TYPING_THROTTLE_MS,
} from "../services/twostrangersProtocol";
import type { ActionMode, ChatMessage, ChatSocketStatus, ServerCountry } from "../types/chat";

export interface UseChatSessionResult {
  status: ChatSocketStatus;
  messages: ChatMessage[];
  peerTyping: boolean;
  hint: string;
  actionMode: ActionMode;
  onlineCount: number | null;
  selfCountry: ServerCountry | null;
  peerCountry: ServerCountry | null;
  live: boolean;
  canReconnect: boolean;
  connect: (countryCode: string) => void;
  reconnect: () => void;
  sendMessage: (rawText: string) => boolean;
  notifyInput: (hasContent: boolean) => void;
  notifyBlur: () => void;
  moveOn: () => void;
  endChat: () => void;
}

export function useChatSession(): UseChatSessionResult {
  const [status, setStatus] = useState<ChatSocketStatus>("idle");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [peerTyping, setPeerTyping] = useState(false);
  const [hint, setHint] = useState("نبحث لك عن لقاء جديد...");
  const [actionMode, setActionMode] = useState<ActionMode>("idle");
  const [onlineCount, setOnlineCount] = useState<number | null>(null);
  const [selfCountry, setSelfCountry] = useState<ServerCountry | null>(null);
  const [peerCountry, setPeerCountry] = useState<ServerCountry | null>(null);

  const socketRef = useRef<WebSocket | null>(null);
  const countryRef = useRef<string | null>(null);
  const statusRef = useRef<ChatSocketStatus>("idle");
  const destroyedRef = useRef(false);
  const manualEndRef = useRef(false);
  const nextMsgIdRef = useRef(1);
  const typingSentRef = useRef(false);
  const lastTypingPingAtRef = useRef(0);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateStatus = useCallback((nextStatus: ChatSocketStatus) => {
    statusRef.current = nextStatus;
    setStatus(nextStatus);
  }, []);

  const clearTimers = useCallback(() => {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (hideTypingTimerRef.current) {
      clearTimeout(hideTypingTimerRef.current);
      hideTypingTimerRef.current = null;
    }
  }, []);

  const sendJson = useCallback((payload: Record<string, unknown>) => {
    const socket = socketRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(payload));
    }
  }, []);

  const hideTyping = useCallback(() => {
    setPeerTyping(false);
    if (hideTypingTimerRef.current) {
      clearTimeout(hideTypingTimerRef.current);
      hideTypingTimerRef.current = null;
    }
  }, []);

  const showTyping = useCallback(() => {
    setPeerTyping(true);
    if (hideTypingTimerRef.current) {
      clearTimeout(hideTypingTimerRef.current);
    }
    hideTypingTimerRef.current = setTimeout(() => {
      hideTyping();
    }, PEER_TYPING_HIDE_MS);
  }, [hideTyping]);

  const stopTypingPing = useCallback(() => {
    const wasSent = typingSentRef.current;
    typingSentRef.current = false;
    lastTypingPingAtRef.current = 0;
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (wasSent) {
      sendJson({ t: "stop" });
    }
  }, [sendJson]);

  const pushMessage = useCallback((text: string, kind: ChatMessage["kind"]) => {
    const entry: ChatMessage = {
      id: nextMsgIdRef.current++,
      text,
      kind,
      timestamp: formatMessageTime(),
    };
    setMessages((prev) => {
      if (prev.length >= MAX_MESSAGES) {
        return [...prev.slice(prev.length - MAX_MESSAGES + 1), entry];
      }
      return [...prev, entry];
    });
  }, []);

  const closeCurrentSocket = useCallback(() => {
    const socket = socketRef.current;
    if (socket) {
      socketRef.current = null;
      try {
        socket.close();
      } catch {
        // Ignore close errors
      }
    }
  }, []);

  const handleServerMessage = useCallback(
    (payload: Record<string, unknown>) => {
      if (typeof payload.t !== "string") return;

      switch (payload.t) {
        case "online":
          if (typeof payload.count === "number") {
            setOnlineCount(payload.count);
          }
          break;
        case "country":
          setSelfCountry(parseServerCountry(payload));
          break;
        case "peer-country":
          setPeerCountry(parseServerCountry(payload));
          break;
        case "waiting":
          updateStatus("waiting");
          setActionMode("idle");
          setHint("نبحث لك عن لقاء جديد...");
          setPeerCountry(null);
          hideTyping();
          break;
        case "matched":
          setMessages([]);
          setHint("");
          hideTyping();
          setPeerCountry(parseServerCountry(payload));
          updateStatus("matched");
          setActionMode("skip");
          break;
        case "msg":
          if (typeof payload.m === "string") {
            hideTyping();
            pushMessage(payload.m, "them");
          }
          break;
        case "typing":
          if (statusRef.current === "matched") {
            showTyping();
          }
          break;
        case "stop":
          hideTyping();
          break;
        case "busy":
          stopTypingPing();
          hideTyping();
          setPeerCountry(null);
          updateStatus("busy");
          setActionMode("idle");
          setHint("لم نعثر على شخص متاح حالياً أو الخادم مزدحم، حاول مرة أخرى بعد قليل.");
          break;
        case "peer-left":
          stopTypingPing();
          hideTyping();
          setPeerCountry(null);
          updateStatus("ended");
          pushMessage("غادر الطرف الآخر المحادثة.", "end");
          setActionMode("next");
          break;
      }
    },
    [hideTyping, pushMessage, showTyping, stopTypingPing, updateStatus]
  );

  const connect = useCallback(
    (countryCode: string) => {
      if (destroyedRef.current) return;
      const normalizedCountry = countryCode.trim().toUpperCase();
      if (!normalizedCountry) return;

      manualEndRef.current = false;
      countryRef.current = normalizedCountry;

      closeCurrentSocket();
      clearTimers();
      typingSentRef.current = false;
      lastTypingPingAtRef.current = 0;
      setPeerTyping(false);
      setPeerCountry(null);
      setMessages([]);
      updateStatus("connecting");
      setActionMode("idle");
      setHint("جاري الاتصال بالخادم...");

      const wsUrl = buildWebSocketUrl(normalizedCountry);
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        if (socketRef.current !== socket || destroyedRef.current) return;
        updateStatus("waiting");
        setActionMode("idle");
        setHint("نبحث لك عن لقاء جديد...");
        sendJson({ t: "join" });
      };

      socket.onmessage = (event) => {
        if (socketRef.current !== socket || destroyedRef.current) return;
        if (typeof event.data !== "string") return;
        try {
          const parsed = JSON.parse(event.data) as Record<string, unknown>;
          if (parsed && typeof parsed === "object") {
            handleServerMessage(parsed);
          }
        } catch {
          // Ignore malformed JSON frames
        }
      };

      socket.onclose = () => {
        if (socketRef.current !== socket || destroyedRef.current) return;
        socketRef.current = null;
        clearTimers();
        typingSentRef.current = false;
        lastTypingPingAtRef.current = 0;
        setPeerTyping(false);
        setPeerCountry(null);
        if (!manualEndRef.current) {
          updateStatus("closed");
          setActionMode("idle");
          setHint("انقطع الاتصال بالخادم. تحقق من اتصالك وأعد المحاولة.");
        }
      };

      socket.onerror = () => {
        // Error state is handled cleanly by onclose
      };
    },
    [clearTimers, closeCurrentSocket, handleServerMessage, sendJson, updateStatus]
  );

  const reconnect = useCallback(() => {
    if (!countryRef.current) return;
    setMessages([]);
    connect(countryRef.current);
  }, [connect]);

  const sendMessage = useCallback(
    (rawText: string): boolean => {
      const trimmed = rawText.trim();
      const socket = socketRef.current;
      if (
        !trimmed ||
        statusRef.current !== "matched" ||
        !socket ||
        socket.readyState !== WebSocket.OPEN
      ) {
        return false;
      }

      const content = trimmed.slice(0, MAX_MESSAGE_LENGTH);
      sendJson({ t: "msg", m: content });
      pushMessage(content, "me");

      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }
      if (typingSentRef.current) {
        typingSentRef.current = false;
        lastTypingPingAtRef.current = 0;
        sendJson({ t: "stop" });
      }
      return true;
    },
    [pushMessage, sendJson]
  );

  const notifyInput = useCallback(
    (hasContent: boolean) => {
      if (statusRef.current !== "matched") return;
      if (!hasContent) {
        if (typingSentRef.current) {
          stopTypingPing();
        }
        return;
      }

      const now = Date.now();
      if (!typingSentRef.current || now - lastTypingPingAtRef.current >= TYPING_THROTTLE_MS) {
        typingSentRef.current = true;
        lastTypingPingAtRef.current = now;
        sendJson({ t: "typing" });
      }

      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }
      typingTimerRef.current = setTimeout(() => {
        typingSentRef.current = false;
        lastTypingPingAtRef.current = 0;
        typingTimerRef.current = null;
        sendJson({ t: "stop" });
      }, TYPING_IDLE_MS);
    },
    [sendJson, stopTypingPing]
  );

  const notifyBlur = useCallback(() => {
    if (typingSentRef.current) {
      stopTypingPing();
    }
  }, [stopTypingPing]);

  const moveOn = useCallback(() => {
    stopTypingPing();
    hideTyping();
    setPeerCountry(null);
    setMessages([]);
    setActionMode("idle");
    setHint("نبحث لك عن لقاء جديد...");

    const socket = socketRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      updateStatus("waiting");
      sendJson({ t: "next" });
    } else if (countryRef.current) {
      connect(countryRef.current);
    }
  }, [connect, hideTyping, sendJson, stopTypingPing, updateStatus]);

  const endChat = useCallback(() => {
    manualEndRef.current = true;
    stopTypingPing();
    hideTyping();
    clearTimers();
    closeCurrentSocket();
    setPeerCountry(null);
    updateStatus("idle");
    setActionMode("idle");
  }, [clearTimers, closeCurrentSocket, hideTyping, stopTypingPing, updateStatus]);

  useEffect(() => {
    destroyedRef.current = false;
    return () => {
      destroyedRef.current = true;
      clearTimers();
      closeCurrentSocket();
    };
  }, [clearTimers, closeCurrentSocket]);

  const live = status === "matched";
  const canReconnect = status === "closed" || status === "busy";

  return {
    status,
    messages,
    peerTyping,
    hint,
    actionMode,
    onlineCount,
    selfCountry,
    peerCountry,
    live,
    canReconnect,
    connect,
    reconnect,
    sendMessage,
    notifyInput,
    notifyBlur,
    moveOn,
    endChat,
  };
}
