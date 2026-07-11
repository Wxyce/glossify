import { useEffect, useState } from "react";
import { generateFlashCards } from "./services/ollama.js";
import "./components/style.css";

import { Recording } from "./components/Recording.jsx";
import { LanguageSelect } from "./components/LanguageSelect.jsx";
import { LANGUAGES } from "./constants/languages";
import { Card } from "./components/card.jsx";
//import { CardsGenerator } from "./components/cardsGenerator.jsx";
import { ReadButton } from "./components/readCard.jsx";
import { Route, Router, Routes } from "react-router-dom";

import { TitleBar } from "./pages/components/titlebar.jsx";

//routes
import { Decks } from "./pages/decks.jsx";
import { Flashcards } from "./pages/flashcard.jsx";
import { Sentence } from "./pages/sentence.jsx";
import { Settings } from "./pages/settings.jsx";

function App() {
  const [loading, setLoading] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState({
    code: "en",
    name: "English",
  });
  const [homeLanguage, setHomeLanguage] = useState({
    code: "en",
    name: "English",
  });

  const [currentCard, setCurrentCard] = useState(0);
  const [cardFront, setCardFront] = useState("");
  const [cardBack, setCardBack] = useState("");

  const [cards, setCards] = useState(null);

  useEffect(() => {
    window.api.getSelectedLanguage().then(setSelectedLanguage);
  }, []);

  const handleSelectedLanguage = (value) => {
    setSelectedLanguage(value);
    window.api.saveSelectedLanguage(value);
  };

  const handleCurrentCard = (value) => {
    switch (value) {
      case "next":
        if (currentCard < cards.length - 1) {
          setCurrentCard((prev) => prev + 1);
        } else {
          setCurrentCard(0);
        }
        break;
      case "prev":
        if (currentCard > 0) {
          setCurrentCard((prev) => prev - 1);
        } else {
          setCurrentCard(cards.length - 1);
        }
        break;
      default:
        break;
    }
    setCardFront(cards[currentCard].front);
    setCardBack(cards[currentCard].back);
  };

  const handleCards = (value) => {
    const map = new Map(Object.entries(JSON.parse(value)));
    setCards(map.get("flashcards"));
  };

  const handleUserSpeech = (value) => {
    const locales = LANGUAGES.map((lang) => lang.code);
    const collator = new Intl.Collator(locales, {
      sensitivity: "base",
    });

    if (!cards) return;

    const compare = (value, cardFront) =>
      collator.compare(value, cardFront) === 0;

    if (compare) {
      console.log(value);
      console.log("correct");
    } else {
      console.log(value);
      console.log("incorrect");
    }
  };

  return (
    <>
      <TitleBar />
      <Routes>
        <Route path="/" element={<Decks />} />
        <Route path="/practice/sentence" element={<Sentence />} />
        <Route path="/practice/:deckid" element={<Flashcards />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </>
  );
}

export default App;
