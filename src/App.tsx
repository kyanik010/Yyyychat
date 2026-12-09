import { useCallback, useState } from "react";
import { ChatWorkspace } from "./components/ChatWorkspace";
import { CountrySelector } from "./components/CountrySelector";
import { EndedSummaryScreen } from "./components/EndedSummaryScreen";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { HeroSection } from "./components/HeroSection";
import { HowItWorksSection } from "./components/HowItWorksSection";
import { useChatSession } from "./hooks/useChatSession";
import type { AppScreen, ArabCountry } from "./types/chat";

export function App() {
  const [screen, setScreen] = useState<AppScreen>("landing");
  const [selectedCountry, setSelectedCountry] = useState<ArabCountry | null>(null);
  const [selectionPromptError, setSelectionPromptError] = useState(false);
  const session = useChatSession();

  const scrollToCountries = useCallback(() => {
    document.getElementById("countries")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const startChat = useCallback(() => {
    if (!selectedCountry) {
      setSelectionPromptError(true);
      scrollToCountries();
      return;
    }
    setSelectionPromptError(false);
    setScreen("chat");
    session.connect(selectedCountry.code);
  }, [selectedCountry, scrollToCountries, session]);

  const handleSelectCountry = useCallback((country: ArabCountry) => {
    setSelectedCountry(country);
    setSelectionPromptError(false);
  }, []);

  const handleEndChat = useCallback(() => {
    session.endChat();
    setScreen("ended_by_user");
  }, [session]);

  const handleReturnHome = useCallback(() => {
    session.endChat();
    setScreen("landing");
  }, [session]);

  const handleReconnect = useCallback(() => {
    setScreen("chat");
    session.reconnect();
  }, [session]);

  if (screen === "chat") {
    return (
      <ChatWorkspace
        session={session}
        selectedCountry={selectedCountry}
        onEndChat={handleEndChat}
        onHome={handleReturnHome}
        onRequireVerify={handleReconnect}
      />
    );
  }

  if (screen === "ended_by_user") {
    return (
      <EndedSummaryScreen
        selectedCountry={selectedCountry}
        onStartNew={startChat}
        onHome={() => setScreen("landing")}
      />
    );
  }

  return (
    <div className="min-h-[100dvh] sodfa-backdrop flex flex-col">
      <Header onStartClick={startChat} onlineCount={session.onlineCount} />
      <main className="flex-1">
        <HeroSection onStartClick={startChat} />
        <CountrySelector
          selectedCountry={selectedCountry}
          onSelectCountry={handleSelectCountry}
          onSearchClick={startChat}
          selectionPromptError={selectionPromptError}
        />
        <HowItWorksSection />
      </main>
      <Footer />
    </div>
  );
}

export default App;
