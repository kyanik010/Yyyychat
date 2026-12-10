import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MessageSquareHeart, X } from "lucide-react";
import type { ChatRoomDefinition } from "../shared/rooms";
import { getPublicRouteByPath, isAdminPath, normalizePathname } from "../shared/seo";
import { CountrySelector } from "./components/CountrySelector";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { HeroSection } from "./components/HeroSection";
import { HowItWorksSection } from "./components/HowItWorksSection";
import {
  NotFoundPage,
  PrivacyPage,
  RandomChatPage,
  RoomsPage,
  SaudiChatPage,
} from "./components/PublicSeoPages";
import { RoomsSection } from "./components/RoomsSection";
import { SplashScreen } from "./components/SplashScreen";
import { useChatSession } from "./hooks/useChatSession";
import { useDocumentSeo } from "./hooks/useDocumentSeo";
import { getSavedRoomNickname, saveRoomNickname, useRoomSession } from "./hooks/useRoomSession";
import type { AppScreen, ArabCountry } from "./types/chat";

const AdminPortal = lazy(() =>
  import("./components/AdminPortal").then((m) => ({ default: m.AdminPortal }))
);
const ChatWorkspace = lazy(() =>
  import("./components/ChatWorkspace").then((m) => ({ default: m.ChatWorkspace }))
);
const RoomChatWorkspace = lazy(() =>
  import("./components/RoomChatWorkspace").then((m) => ({ default: m.RoomChatWorkspace }))
);
const EndedSummaryScreen = lazy(() =>
  import("./components/EndedSummaryScreen").then((m) => ({ default: m.EndedSummaryScreen }))
);
const FeedbackModal = lazy(() =>
  import("./components/FeedbackModal").then((m) => ({ default: m.FeedbackModal }))
);

function RouteLoadingFallback() {
  return (
    <div className="min-h-[100dvh] sodfa-backdrop flex items-center justify-center p-6 text-sm text-[#cbbfe0]">
      جاري التحميل...
    </div>
  );
}

export function App() {
  const [pathname, setPathname] = useState(() =>
    typeof window !== "undefined" ? normalizePathname(window.location.pathname) : "/"
  );

  useDocumentSeo(pathname);

  useEffect(() => {
    const onPopState = () => setPathname(normalizePathname(window.location.pathname));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((targetPath: string) => {
    const normalized = normalizePathname(targetPath);
    if (typeof window !== "undefined") {
      if (normalizePathname(window.location.pathname) !== normalized) {
        window.history.pushState(null, "", normalized);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    setPathname(normalized);
  }, []);

  if (isAdminPath(pathname)) {
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        <AdminPortal />
      </Suspense>
    );
  }

  return <MainPlatform pathname={pathname} onNavigate={navigate} />;
}

interface MainPlatformProps {
  pathname: string;
  onNavigate: (path: string) => void;
}

const FEEDBACK_THREAD_FLAG_KEY = "sodfa_has_feedback_thread";

function readLocalFeedbackFlag(): boolean {
  try {
    return localStorage.getItem(FEEDBACK_THREAD_FLAG_KEY) === "1";
  } catch {
    return false;
  }
}

function writeLocalFeedbackFlag(active: boolean): void {
  try {
    if (active) {
      localStorage.setItem(FEEDBACK_THREAD_FLAG_KEY, "1");
    } else {
      localStorage.removeItem(FEEDBACK_THREAD_FLAG_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function MainPlatform({ pathname, onNavigate }: MainPlatformProps) {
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
  const roomStatsLoadedRef = useRef(false);
  const roomStatsDirtyRef = useRef(false);

  const activeRoute = getPublicRouteByPath(pathname);
  const routeShowsRooms =
    activeRoute?.id === "home" || activeRoute?.id === "rooms" || activeRoute?.id === "saudi-chat";

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
    try {
      sessionStorage.setItem("sodfa_splash_seen", "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (screen !== "landing" || !routeShowsRooms) return;
    if (roomStatsLoadedRef.current && !roomStatsDirtyRef.current) return;

    const controller = new AbortController();
    const delayMs = roomStatsDirtyRef.current ? 150 : 0;

    const runFetch = () => {
      fetch("/api/rooms/stats", {
        cache: "no-store",
        signal: controller.signal,
      })
        .then((res) => res.json() as Promise<{ ok?: boolean; counts?: Record<string, number> }>)
        .then((data) => {
          if (controller.signal.aborted) return;
          if (data.ok && data.counts) {
            setRoomCounts(data.counts);
            roomStatsLoadedRef.current = true;
            roomStatsDirtyRef.current = false;
          }
        })
        .catch(() => {
          // Ignore aborted or transient stats fetch errors
        });
    };

    if (delayMs > 0) {
      const timer = setTimeout(runFetch, delayMs);
      return () => {
        clearTimeout(timer);
        controller.abort();
      };
    }

    runFetch();
    return () => {
      controller.abort();
    };
  }, [screen, routeShowsRooms]);

  // Check active feedback thread ONLY if this browser previously established one
  useEffect(() => {
    if (!readLocalFeedbackFlag()) return;

    const controller = new AbortController();
    fetch("/api/feedback/thread", {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => res.json() as Promise<{ ok?: boolean; hasThread?: boolean; unreadReplies?: number }>)
      .then((data) => {
        if (controller.signal.aborted || !data.ok) return;
        if (data.hasThread) {
          setHasFeedbackThread(true);
          const count = typeof data.unreadReplies === "number" ? data.unreadReplies : 0;
          setUnreadReplies(count);
          if (count > 0) setReplyToastVisible(true);
        } else {
          writeLocalFeedbackFlag(false);
          setHasFeedbackThread(false);
          setUnreadReplies(0);
        }
      })
      .catch(() => {
        // Ignore aborted or initial thread check errors
      });
    return () => {
      controller.abort();
    };
  }, []);

  // Real-time feedback reply notification WebSocket (active only when user has a thread; relies on DO Hibernation without pings)
  useEffect(() => {
    if (!hasFeedbackThread) return;

    const wsUrl = new URL("/ws/inbox/user", window.location.origin);
    wsUrl.protocol = wsUrl.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(wsUrl.toString());
    inboxWsRef.current = ws;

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
      setSelectedCountry(country);
      setSelectionPromptError(false);
      setScreen("chat");
      session.connect(country.code);
    },
    [session]
  );

  const handleStartFromHeroOrHeader = useCallback(() => {
    const el = document.getElementById("countries");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    onNavigate("/random-chat");
  }, [onNavigate]);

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
      roomStatsDirtyRef.current = true;
      roomSession.joinRoom(room, roomNickname);
      setScreen("room");
    },
    [roomNickname, roomSession]
  );

  const handleLeaveRoom = useCallback(() => {
    roomSession.leaveRoom();
    roomStatsDirtyRef.current = true;
    setScreen("landing");
  }, [roomSession]);

  const handleNicknameChange = useCallback((val: string) => {
    setRoomNickname(val);
    saveRoomNickname(val.trim().slice(0, 24) || "عضو صُدفة");
  }, []);

  const handleOpenFeedback = useCallback(() => {
    setReplyToastVisible(false);
    setFeedbackOpen(true);
  }, []);

  const handleThreadEstablished = useCallback((unread: number) => {
    writeLocalFeedbackFlag(true);
    setHasFeedbackThread(true);
    setUnreadReplies(unread);
  }, []);

  const handleNavigatePublic = useCallback(
    (path: string) => {
      setScreen("landing");
      onNavigate(path);
    },
    [onNavigate]
  );

  return (
    <>
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}

      {screen === "chat" && (
        <Suspense fallback={<RouteLoadingFallback />}>
          <ChatWorkspace
            session={session}
            selectedCountry={selectedCountry}
            onEndChat={handleEndChat}
            onHome={handleReturnHomeFromChat}
          />
        </Suspense>
      )}

      {screen === "room" && (
        <Suspense fallback={<RouteLoadingFallback />}>
          <RoomChatWorkspace session={roomSession} onLeave={handleLeaveRoom} />
        </Suspense>
      )}

      {screen === "ended_by_user" && (
        <Suspense fallback={<RouteLoadingFallback />}>
          <EndedSummaryScreen
            selectedCountry={selectedCountry}
            onStartNew={handleStartNewChat}
            onHome={() => setScreen("landing")}
          />
        </Suspense>
      )}

      {screen === "landing" && (
        <div className="min-h-[100dvh] sodfa-backdrop flex flex-col">
          <Header
            currentPath={pathname}
            onNavigate={handleNavigatePublic}
            onStartClick={handleStartFromHeroOrHeader}
            onOpenFeedback={handleOpenFeedback}
            unreadReplies={unreadReplies}
          />
          <main className="flex-1">
            {activeRoute?.id === "home" && (
              <>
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
              </>
            )}

            {activeRoute?.id === "random-chat" && (
              <RandomChatPage
                selectedCountry={selectedCountry}
                onSelectCountry={handleSelectCountry}
                onSearchClick={handleSearchClick}
                selectionPromptError={selectionPromptError}
                onlineCount={session.onlineCount}
                onNavigate={handleNavigatePublic}
              />
            )}

            {activeRoute?.id === "rooms" && (
              <RoomsPage
                roomCounts={roomCounts}
                nickname={roomNickname}
                onNicknameChange={handleNicknameChange}
                onEnterRoom={handleEnterRoom}
                onNavigate={handleNavigatePublic}
              />
            )}

            {activeRoute?.id === "saudi-chat" && (
              <SaudiChatPage
                roomCounts={roomCounts}
                onStartCountryChat={startChatWithCountry}
                onEnterRoom={handleEnterRoom}
                onNavigate={handleNavigatePublic}
              />
            )}

            {activeRoute?.id === "privacy" && (
              <PrivacyPage
                onOpenFeedback={handleOpenFeedback}
                onNavigate={handleNavigatePublic}
              />
            )}

            {!activeRoute && (
              <NotFoundPage pathname={pathname} onNavigate={handleNavigatePublic} />
            )}
          </main>
          <Footer onNavigate={handleNavigatePublic} onOpenFeedback={handleOpenFeedback} />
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

      {feedbackOpen && (
        <Suspense fallback={null}>
          <FeedbackModal
            isOpen={feedbackOpen}
            onClose={() => setFeedbackOpen(false)}
            onThreadEstablished={handleThreadEstablished}
          />
        </Suspense>
      )}
    </>
  );
}

export default App;
