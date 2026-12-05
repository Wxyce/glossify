import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { Card } from "./components/cards/card";
import { LANGUAGES } from "../constants/languages";

import { CardControls } from "./components/cards/cardControls";

function EmptyFlashcards() {
  const navigate = useNavigate();
  return (
    <>
      <button onClick={() => navigate("/")}>Decks</button>
      <p>No cards in the deck...</p>
    </>
  );
}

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

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle(`Practicing ${deckName}`);
    }
  }, [deckName]);

  const startSession = async (deckId, lang) => {
    const session = await window.api.startSession({
      deckId: deckId,
      language: lang,
    });
    console.log("the session is,", session.lastInsertRowid);
    setSessionId(session.lastInsertRowid);
  };

  //will also start session after loading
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

    //getting study amount
    const studyAmount = Math.min(Math.floor(deck.studyAmount * 0.2), 20);

    cards = await window.api.getPersonalizedCards({
      id: deck_id,
      amount: studyAmount,
    });
    setCards(cards);
    setCurrentCard(0);
    setLoading(false);
    setDeckName(deck.name);

    //starting session
  };

  useEffect(() => {
    loadCards(deckid);
  }, []);

  useEffect(() => {
    //use effect to start session on loading deck
    startSession(deckid, selectedLanguage.code);
  }, [selectedLanguage.code]);

  const handleCardStep = (step) => {
    console.log(step);

    //any cardstep resets sentence
    setSentence(null);

    if (step === "next") {
      nextCard();
    } else if (step === "prev") {
      previousCard();
    }
    console.log(cards[currentCard]);
  };

  const previousCard = () => {
    if (currentCard > 0) {
      setCurrentCard((prev) => prev - 1);
    } else {
      setCurrentCard(cards.length - 1);
    }
  };

  const nextCard = () => {
    if (currentCard < cards.length - 1) {
      setCurrentCard((prev) => prev + 1);
    } else {
      //wrap up session here
      navigate(`/wrapup/${deckid}`, { state: { sessionId: sessionId } });
    }
  };

  const updateCardSession = async (cardId, correct) => {
    const cardSession = window.api.updateCardStudy({
      id: cardId,
      correct: correct,
    });
    console.log("updated card", cardSession);
    return;
  };

  const recordPractice = async (correct) => {
    console.log(correct);
    //update cards stats before setting session
    let card = cards[currentCard].id;
    await updateCardSession(card, correct);

    //when there is a session record it
    const recordedSession = await window.api.recordPractice({
      sessionId: sessionId,
      correct: correct,
    });
    console.log("recorded session", recordedSession);
  };

  const handlePronunciation = async (pronunciation) => {
    console.log(pronunciation);
    if (!pronunciation.success) return;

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
    return <EmptyFlashcards></EmptyFlashcards>;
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
