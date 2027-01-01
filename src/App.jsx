import "./components/style.css";
import { useEffect, useState } from "react";
import { Route, Routes, useLocation, useNavigate } from "react-router-dom";

import { TitleBar } from "./pages/components/titlebar.jsx";
import { DecksRefreshProvider } from "./pages/components/decks/decksRefreshContext.jsx";

//routes
import { Decks } from "./pages/decks.jsx";
import { Flashcards } from "./pages/flashcard.jsx";
import { Settings } from "./pages/settings.jsx";
import { Scene } from "./pages/scene.jsx";
import { Stats } from "./pages/stats.jsx";
import { Cards } from "./pages/cards.jsx";

import "./pages/styles/global.css";
import { WrapUp } from "./pages/sessionWrapUp.jsx";
import { TooltipProvider } from "./components/ui/tooltip";
import { DeckFilterProvider } from "./pages/components/decks/deckfilterContext";
import { preloadDecks } from "./pages/components/decks/decksSelector";
import { Toaster } from "./components/ui/toast";
import { Onboarding, OnboardingProvider } from "./pages/onboarding.jsx";
import { AnimatePresence, motion } from "motion/react";
import { DecksTransferProvider } from "./pages/components/editcards/deckTransferContext";

function App({ onboardingActive = true }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [showOnboarding, setShowOnboarding] = useState(onboardingActive);

  useEffect(() => {
    const setTitle = async () => {
      await window.api.updateTitleType("onboarding");
    };

    if (showOnboarding) {
      setTitle();
    }
  }, [showOnboarding]);

  //load decks while onboarding is showing so the decks page is ready instantly
  useEffect(() => {
    preloadDecks();
  }, []);

  async function handleOnboardingComplete() {
    try {
      await window.api?.saveOnboardingActive?.(false);
    } catch (error) {
      console.error("failed to save onboarding state", error);
      return;
    }

    //avoid a blank decks page while the deck list is still loading
    await preloadDecks();

    navigate("/");
    setShowOnboarding(false);
  }

  async function handleReplayOnboarding() {
    try {
      await window.api?.saveOnboardingActive?.(true);
    } catch (error) {
      console.error("failed to save onboarding state", error);
    }

    preloadDecks();
    setShowOnboarding(true);
  }

  return (
    <DecksRefreshProvider>
      <DeckFilterProvider>
        <DecksTransferProvider>
          <OnboardingProvider onReplay={handleReplayOnboarding}>
            <div id="App">
              <TitleBar />
              <main id="App-content">
                {showOnboarding ? (
                  <Onboarding onComplete={handleOnboardingComplete} />
                ) : (
                  <TooltipProvider>
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={location.pathname}
                        id="App-screen-scroll"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                      >
                        <Routes location={location}>
                          <Route path="/" element={<Decks />} />
                          <Route
                            path="/practice/:deckid"
                            element={<Flashcards />}
                          />
                          <Route path="/scenario/:deckid" element={<Scene />} />
                          <Route path="/wrapup/:deckid" element={<WrapUp />} />
                          <Route path="/settings" element={<Settings />} />
                          <Route path="/stats" element={<Stats />} />
                          <Route path="/cards/:deckid" element={<Cards />} />
                        </Routes>
                      </motion.div>
                    </AnimatePresence>
                    <Toaster />
                  </TooltipProvider>
                )}
              </main>
            </div>
          </OnboardingProvider>
        </DecksTransferProvider>
      </DeckFilterProvider>
    </DecksRefreshProvider>
  );
}

export default App;
