import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { Card } from "./components/cards/BetterCard";
import { LANGUAGES } from "../constants/languages";

import { CardsGenerator } from "./components/cards/cardsGenerator";
import { easeIn, easeInOut } from "motion";
import { CardControls } from "./components/cards/cardControls";

export function Flashcards() {
  const navigate = useNavigate();
  const { deckid } = useParams();

  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState({
    code: "en",
    name: "English",
  });
  const [homeLanguage, setHomeLanguage] = useState({
    code: "en",
    name: "English",
  });

  const [currentCard, setCurrentCard] = useState(0);

  const [cards, setCards] = useState([]);

  //passing these through the card for score and sentence
  const [sentence, setSentence] = useState(null);
  const [score, setScore] = useState(null);

  const loadCards = async (deck_id) => {
    //get the deck first to see if its universal
    setLoading(true);
    const deck = await window.api.selectDeck(deck_id);
    let cards = [];

    const matchedLanguage = LANGUAGES.find(
      (lang) => lang.code == deck.language,
    );

    if (matchedLanguage) {
      setSelectedLanguage(matchedLanguage);
    } else {
      setSelectedLanguage({ code: deck.language, name: "unknown" });
    }

    if (deck.type === "universal") {
      cards = await window.api.getCardsFromLang(deck.language);
    } else {
      cards = await window.api.getCardsFromDeck(deck_id);
    }
    setCards(cards);
    setCurrentCard(0);
    setLoading(false);
  };

  useEffect(() => {
    loadCards(deckid);
  }, []);

  const handleCardStep = (step) => {
    console.log(step);

    //any cardstep resets sentence
    setSentence(null);

    if (step === "next") {
      if (currentCard < cards.length - 1) {
        setCurrentCard((prev) => prev + 1);
      } else {
        setCurrentCard(0);
      }
    } else if (step === "prev") {
      if (currentCard > 0) {
        setCurrentCard((prev) => prev - 1);
      } else {
        setCurrentCard(cards.length - 1);
      }
    }
    console.log(cards[currentCard]);
  };

  if (loading) {
    return <p>loading cards...</p>;
  }

  if (cards.length === 0) {
    return <p>No cards in the deck...</p>;
  }

  return (
    <>
      <h1>flashcards {deckid}</h1>
      <button onClick={() => navigate("/")}>Decks</button>
      <button
        onClick={() => {
          loadCards(1);
          console.log(cards);
        }}
      >
        print cards
      </button>
      <Card
        front={cards[currentCard].word}
        back={cards[currentCard].translation}
        cardStep={handleCardStep}
        language={selectedLanguage.code}
        sentence={sentence}
      />
      <CardControls
        selectedLanguageCode={selectedLanguage.code}
        selectedLanguage={selectedLanguage.name}
        word={cards[currentCard].word}
        onFinished={(e) => console.log(e)}
        onSentenceGenerated={setSentence}
      />
    </>
  );
}
