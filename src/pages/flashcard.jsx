import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { Card } from "./components/cards/BetterCard";
import { LANGUAGES } from "../constants/languages";

import { CardsGenerator } from "./components/cards/cardsGenerator";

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
  const [cardFront, setCardFront] = useState("");
  const [cardBack, setCardBack] = useState("");

  const [cards, setCards] = useState([]);

  async function loadCards(deck_id) {
    //get the deck first to see if its universal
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
  }

  useEffect(() => {
    loadCards(deckid);
  }, []);

  async function createCard() {
    await window.api.createCard({
      deck_id: deckid,
      front: "test",
      back: "test2",
      difficulty: 1,
    });
    loadCards(deckid);
    console.log("created card,", cards);
  }

  return (
    <>
      <h1>flashcards {deckid}</h1>
      <CardsGenerator
        selectedLanguage={selectedLanguage}
        homeLanguage={homeLanguage}
        deckid={deckid}
        onGenerate={() => loadCards(deckid)}
      />
      <button onClick={() => navigate("/")}>Decks</button>
      <button onClick={createCard}>card</button>
      <button
        onClick={() => {
          loadCards(1);
          console.log(cards);
        }}
      >
        print cards
      </button>
      <Card front="test" back="poop" />
    </>
  );
}
