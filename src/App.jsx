import "./components/style.css";
import { Route, Routes } from "react-router-dom";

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
import { Toaster } from "./components/ui/toast";

function App() {
  return (
    <DecksRefreshProvider>
      <DeckFilterProvider>
        <div id="App">
          <TitleBar />
          <main id="App-content">
            <TooltipProvider>
              <Routes>
                <Route path="/" element={<Decks />} />
                <Route path="/practice/:deckid" element={<Flashcards />} />
                <Route path="/scenario/:deckid" element={<Scene />} />
                <Route path="/wrapup/:deckid" element={<WrapUp />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/stats" element={<Stats />} />
                <Route path="/cards/:deckid" element={<Cards />} />
              </Routes>
              <Toaster />
            </TooltipProvider>
          </main>
        </div>
      </DeckFilterProvider>
    </DecksRefreshProvider>
  );
}

export default App;
