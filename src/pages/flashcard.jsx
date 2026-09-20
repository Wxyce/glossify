import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { Card } from "./components/cards/card";
import { LANGUAGES } from "../constants/languages";

import { CardControls } from "./components/cards/cardControls";

export function Flashcards() {
  const navigate = useNavigate();
  const { deckid } = useParams();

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

  const [cards, setCards] = useState([]);
  const [deckName, setDeckName] = useState("");

  //passing these through the card for score and sentence
  const [sentence, setSentence] = useState(null);

  //session id for the study stats
  const [sessionId, setSessionId] = useState(null);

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
      setDeckName(deck.name);
    } else {
      cards = await window.api.getCardsFromDeck(deck_id);
      setDeckName(deck.name);
    }
    setCards(cards);
    setCurrentCard(0);
    setLoading(false);
  };

  useEffect(() => {
    loadCards(deckid);
  }, []);

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle(`Practicing ${deckName}`);
    }
  }, [deckName]);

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

  const updateCardSession = async (cardId, correct) => {
    const cardSession = window.api.updateCardStudy({
      id: cardId,
      correct: correct,
    });
    console.log("updated card", cardSession);
    return;
  };

  const startSession = async (deckId, lang, correct) => {
    const session = window.api.startSession({
      deckId: deckId,
      language: lang,
      correct: correct,
    });
    console.log("the session is,", session.lastInsertRowid);
    setSessionId(session.lastInsertRowid);
    return;
  };

  const recordPractice = async (correct) => {
    console.log(correct);
    //update cards stats before setting session
    await updateCardSession(currentCard, correct);

    //testing if there is a session in currently
    if (!sessionId) {
      //start session
      await startSession(deckid, selectedLanguage.code, correct);
      return;
    }

    //when there is a session record it
    const recordedSession = await window.api.recordPractice({
      sessionId: sessionId,
      correct: correct,
    });
    console.log("recorded session", recordedSession);
  };

  const handlePronunciation = async (pronunciation) => {
    console.log(pronunciation);
    if (!pronunciation.success) console.log("pronunciation error");

    //see the score, the threshold for being correct is 70%
    if (pronunciation.data?.score >= 0.7) {
      recordPractice(true);
    } else {
      recordPractice(false);
    }
  };

  if (loading) {
    return <p>loading cards...</p>;
  }

  if (cards.length === 0) {
    return (
      <>
        <button onClick={() => navigate("/")}>Decks</button>
        <p>No cards in the deck...</p>
      </>
    );
  }

  return (
    <>
      <button onClick={() => navigate("/")}>Decks</button>
      <button
        onClick={() => {
          loadCards(deckid);
          console.log(cards);
        }}
      >
        print cards
      </button>
      <Card
        front={cards[currentCard].word}
        back={cards[currentCard].translation}
        cardStep={handleCardStep}
        correct={recordPractice}
        language={selectedLanguage.code}
        sentence={sentence}
      />
      <CardControls
        selectedLanguageCode={selectedLanguage.code}
        selectedLanguage={selectedLanguage.name}
        word={cards[currentCard].word}
        onPronunce={handlePronunciation}
        onSentenceGenerated={setSentence}
      />
    </>
  );
}
