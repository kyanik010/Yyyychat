import { useCallback, useState } from "react";
import { ChatWorkspace } from "./components/ChatWorkspace";
import { CountrySelector } from "./components/CountrySelector";
import { EndedSummaryScreen } from "./components/EndedSummaryScreen";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { HeroSection } from "./components/HeroSection";
import { HowItWorksSection } from "./components/HowItWorksSection";
import { VerifySearchModal } from "./components/VerifySearchModal";
import { useChatSession } from "./hooks/useChatSession";
import type { AppScreen, ArabCountry } from "./types/chat";

export function App() {
  const [screen, setScreen] = useState<AppScreen>("landing");
  const [selectedCountry, setSelectedCountry] = useState<ArabCountry | null>(null);
  const [selectionPromptError, setSelectionPromptError] = useState(false);

  const session = useChatSession();

  const scrollToCountries = useCallback(() => {
    const el = document.getElementById("countries");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const handleStartFromHeroOrHeader = useCallback(() => {
    if (selectedCountry) {
      setSelectionPromptError(false);
      setScreen("verify");
      return;
    }
    scrollToCountries();
  }, [selectedCountry, scrollToCountries]);

  const handleSelectCountry = useCallback((country: ArabCountry) => {
    setSelectedCountry(country);
    setSelectionPromptError(false);
  }, []);

  const handleSearchClick = useCallback(() => {
    if (!selectedCountry) {
      setSelectionPromptError(true);
      scrollToCountries();
      return;
    }
    setSelectionPromptError(false);
    setScreen("verify");
  }, [selectedCountry, scrollToCountries]);

  const handleVerified = useCallback(
    (ticket: string) => {
      setScreen("chat");
      session.connect(ticket);
    },
    [session]
  );

  const handleEndChat = useCallback(() => {
    session.endChat();
    setScreen("ended_by_user");
  }, [session]);

  const handleReturnHome = useCallback(() => {
    session.endChat();
    setScreen("landing");
  }, [session]);

  const handleRequireVerify = useCallback(() => {
    session.endChat();
    setScreen("verify");
  }, [session]);

  if (screen === "verify") {
    return (
      <VerifySearchModal
        selectedCountry={selectedCountry}
        onVerified={handleVerified}
        onBack={() => setScreen("landing")}
      />
    );
  }

  if (screen === "chat") {
    return (
      <ChatWorkspace
        session={session}
        selectedCountry={selectedCountry}
        onEndChat={handleEndChat}
        onHome={handleReturnHome}
        onRequireVerify={handleRequireVerify}
      />
    );
  }

  if (screen === "ended_by_user") {
    return (
      <EndedSummaryScreen
        selectedCountry={selectedCountry}
        onStartNew={() => setScreen("verify")}
        onHome={() => setScreen("landing")}
      />
    );
  }

  return (
    <div className="min-h-[100dvh] sodfa-backdrop flex flex-col">
      <Header
        onStartClick={handleStartFromHeroOrHeader}
        onlineCount={session.onlineCount}
      />
      <main className="flex-1">
        <HeroSection onStartClick={handleStartFromHeroOrHeader} />
        <CountrySelector
          selectedCountry={selectedCountry}
          onSelectCountry={handleSelectCountry}
          onSearchClick={handleSearchClick}
          selectionPromptError={selectionPromptError}
        />
        <HowItWorksSection />
      </main>
      <Footer />
    </div>
  );
}

export default App;
