import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MessageSquareHeart, X } from "lucide-react";
import type { ChatRoomDefinition } from "../shared/rooms";
import { AdminPortal } from "./components/AdminPortal";
import { ChatWorkspace } from "./components/ChatWorkspace";
import { CountrySelector } from "./components/CountrySelector";
import { EndedSummaryScreen } from "./components/EndedSummaryScreen";
import { FeedbackModal } from "./components/FeedbackModal";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { HeroSection } from "./components/HeroSection";
import { HowItWorksSection } from "./components/HowItWorksSection";
import { RoomChatWorkspace } from "./components/RoomChatWorkspace";
import { RoomsSection } from "./components/RoomsSection";
import { SplashScreen } from "./components/SplashScreen";
import { useChatSession } from "./hooks/useChatSession";
import { getSavedRoomNickname, saveRoomNickname, useRoomSession } from "./hooks/useRoomSession";
import type { AppScreen, ArabCountry } from "./types/chat";

export function App() {
  const [pathname, setPathname] = useState(() =>
    typeof window !== "undefined" ? window.location.pathname : "/"
  );

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return <AdminPortal />;
  }

  return <MainPlatform />;
}

function MainPlatform() {
  const [showSplash, setShowSplash] = useState(() => {
    try {
      return sessionStorage.getItem("sodfa_splash_seen") !== "1";
    } catch {
      return false;
    }
  });

  const [screen, setScreen] = useState<AppScreen | "room">("landing");
  const [selectedCountry, setSelectedCountry] = useState<ArabCountry | null>(null);
  const [selectionPromptError, setSelectionPromptError] = useState(false);

  const [roomNickname, setRoomNickname] = useState(() => getSavedRoomNickname());
  const [roomCounts, setRoomCounts] = useState<Record<string, number>>({});

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [hasFeedbackThread, setHasFeedbackThread] = useState(false);
  const [unreadReplies, setUnreadReplies] = useState(0);
  const [replyToastVisible, setReplyToastVisible] = useState(false);

  const session = useChatSession();
  const roomSession = useRoomSession();
  const inboxWsRef = useRef<WebSocket | null>(null);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
    try {
      sessionStorage.setItem("sodfa_splash_seen", "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const refreshRoomStats = useCallback(async () => {
    try {
      const res = await fetch("/api/rooms/stats", { cache: "no-store" });
      const data = (await res.json()) as { ok?: boolean; counts?: Record<string, number> };
      if (data.ok && data.counts) {
        setRoomCounts(data.counts);
      }
    } catch {
      // Ignore transient stats fetch errors
    }
  }, []);

  useEffect(() => {
    if (screen !== "landing") return;
    void refreshRoomStats();
    const timer = setInterval(() => {
      void refreshRoomStats();
    }, 25_000);
    return () => clearInterval(timer);
  }, [screen, refreshRoomStats]);

  // Check if current visitor already has an active feedback thread
  useEffect(() => {
    let cancelled = false;
    fetch("/api/feedback/thread", { credentials: "include", cache: "no-store" })
      .then((res) => res.json() as Promise<{ ok?: boolean; hasThread?: boolean; unreadReplies?: number }>)
      .then((data) => {
        if (cancelled || !data.ok) return;
        if (data.hasThread) {
          setHasFeedbackThread(true);
          const count = typeof data.unreadReplies === "number" ? data.unreadReplies : 0;
          setUnreadReplies(count);
          if (count > 0) setReplyToastVisible(true);
        }
      })
      .catch(() => {
        // Ignore initial thread check error
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Real-time feedback reply notification WebSocket (active only when user has a thread)
  useEffect(() => {
    if (!hasFeedbackThread) return;

    const wsUrl = new URL("/ws/inbox/user", window.location.origin);
    wsUrl.protocol = wsUrl.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(wsUrl.toString());
    inboxWsRef.current = ws;

    const ping = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ t: "ping" }));
      }
    }, 25_000);

    ws.onmessage = (ev) => {
      if (typeof ev.data !== "string") return;
      try {
        const payload = JSON.parse(ev.data) as { t?: string; unreadReplies?: number };
        if (payload.t === "inbox:status" && typeof payload.unreadReplies === "number") {
          setUnreadReplies(payload.unreadReplies);
          if (payload.unreadReplies > 0) setReplyToastVisible(true);
        }
        if (payload.t === "inbox:reply") {
          const count = typeof payload.unreadReplies === "number" ? payload.unreadReplies : 1;
          setUnreadReplies(count);
          setReplyToastVisible(true);
        }
      } catch {
        // Ignore invalid frames
      }
    };

    return () => {
      clearInterval(ping);
      ws.close();
      inboxWsRef.current = null;
    };
  }, [hasFeedbackThread]);

  const totalRoomUsers = useMemo(
    () => Object.values(roomCounts).reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0),
    [roomCounts]
  );

  const scrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const startChatWithCountry = useCallback(
    (country: ArabCountry) => {
      setSelectionPromptError(false);
      setScreen("chat");
      session.connect(country.code);
    },
    [session]
  );

  const handleStartFromHeroOrHeader = useCallback(() => {
    if (selectedCountry) {
      startChatWithCountry(selectedCountry);
      return;
    }
    scrollToSection("countries");
  }, [selectedCountry, scrollToSection, startChatWithCountry]);

  const handleSelectCountry = useCallback((country: ArabCountry) => {
    setSelectedCountry(country);
    setSelectionPromptError(false);
  }, []);

  const handleSearchClick = useCallback(() => {
    if (!selectedCountry) {
      setSelectionPromptError(true);
      scrollToSection("countries");
      return;
    }
    startChatWithCountry(selectedCountry);
  }, [selectedCountry, scrollToSection, startChatWithCountry]);

  const handleEndChat = useCallback(() => {
    session.endChat();
    setScreen("ended_by_user");
  }, [session]);

  const handleReturnHomeFromChat = useCallback(() => {
    session.endChat();
    setScreen("landing");
  }, [session]);

  const handleStartNewChat = useCallback(() => {
    if (selectedCountry) {
      startChatWithCountry(selectedCountry);
      return;
    }
    setScreen("landing");
  }, [selectedCountry, startChatWithCountry]);

  const handleEnterRoom = useCallback(
    (room: ChatRoomDefinition) => {
      roomSession.joinRoom(room, roomNickname);
      setScreen("room");
    },
    [roomNickname, roomSession]
  );

  const handleLeaveRoom = useCallback(() => {
    roomSession.leaveRoom();
    setScreen("landing");
    void refreshRoomStats();
  }, [refreshRoomStats, roomSession]);

  const handleNicknameChange = useCallback((val: string) => {
    setRoomNickname(val);
    saveRoomNickname(val.trim().slice(0, 24) || "عضو صُدفة");
  }, []);

  const handleOpenFeedback = useCallback(() => {
    setReplyToastVisible(false);
    setFeedbackOpen(true);
  }, []);

  const handleThreadEstablished = useCallback((unread: number) => {
    setHasFeedbackThread(true);
    setUnreadReplies(unread);
  }, []);

  return (
    <>
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}

      {screen === "chat" && (
        <ChatWorkspace
          session={session}
          selectedCountry={selectedCountry}
          onEndChat={handleEndChat}
          onHome={handleReturnHomeFromChat}
        />
      )}

      {screen === "room" && (
        <RoomChatWorkspace session={roomSession} onLeave={handleLeaveRoom} />
      )}

      {screen === "ended_by_user" && (
        <EndedSummaryScreen
          selectedCountry={selectedCountry}
          onStartNew={handleStartNewChat}
          onHome={() => setScreen("landing")}
        />
      )}

      {screen === "landing" && (
        <div className="min-h-[100dvh] sodfa-backdrop flex flex-col">
          <Header
            onStartClick={handleStartFromHeroOrHeader}
            onOpenFeedback={handleOpenFeedback}
            unreadReplies={unreadReplies}
          />
          <main className="flex-1">
            <HeroSection
              onStartClick={handleStartFromHeroOrHeader}
              onRoomsClick={() => scrollToSection("rooms")}
              onOpenFeedback={handleOpenFeedback}
              onlineCount={session.onlineCount}
              totalRoomUsers={totalRoomUsers}
              unreadReplies={unreadReplies}
            />
            <CountrySelector
              selectedCountry={selectedCountry}
              onSelectCountry={handleSelectCountry}
              onSearchClick={handleSearchClick}
              selectionPromptError={selectionPromptError}
            />
            <RoomsSection
              roomCounts={roomCounts}
              nickname={roomNickname}
              onNicknameChange={handleNicknameChange}
              onEnterRoom={handleEnterRoom}
            />
            <HowItWorksSection />
          </main>
          <Footer onOpenFeedback={handleOpenFeedback} />
        </div>
      )}

      {replyToastVisible && !feedbackOpen && (
        <div className="fixed bottom-4 left-4 z-40 max-w-xs sm:max-w-sm sodfa-surface rounded-2xl border border-[#ec1d6e]/50 p-4 shadow-2xl flex items-start gap-3">
          <MessageSquareHeart className="w-5 h-5 text-[#ec1d6e] shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-xs sm:text-sm font-bold text-[#fff5ee] m-0">
              وصل رد جديد من إدارة صُدفة
            </p>
            <button
              type="button"
              onClick={handleOpenFeedback}
              className="mt-1.5 text-xs font-semibold text-[#f7c588] hover:underline cursor-pointer"
            >
              عرض الرد الآن
            </button>
          </div>
          <button
            type="button"
            onClick={() => setReplyToastVisible(false)}
            aria-label="إغلاق الإشعار"
            className="text-[#8f82a8] hover:text-[#fff5ee] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <FeedbackModal
        isOpen={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        onThreadEstablished={handleThreadEstablished}
      />
    </>
  );
}

export default App;
