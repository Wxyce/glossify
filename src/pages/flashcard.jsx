import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { VoiceBeam } from "voice-glow";

import { Card } from "./components/cards/card";
import { LANGUAGES } from "../constants/languages";

import { CardControls } from "./components/cards/cardControls";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { CalendarOff, FileX, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { resolveStudyAmount } from "../lib/study";

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function isStudyDayToday(studyDates) {
  try {
    const days = JSON.parse(studyDates);
    return Array.isArray(days) && days.includes(WEEKDAYS[new Date().getDay()]);
  } catch {
    return false;
  }
}

function NoCardsDueToday() {
  const navigate = useNavigate();
  return (
    <>
      <Empty className="h-full w-full">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarOff />
          </EmptyMedia>
          <EmptyTitle>No Cards Due Today</EmptyTitle>
          <EmptyDescription>
            You don't have any cards due today. Come back later for more cards.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={() => navigate("/")}>
            Home
          </Button>
        </EmptyContent>
      </Empty>
    </>
  );
}

function EmptyFlashcards({ id }) {
  const navigate = useNavigate();
  return (
    <>
      <Empty className="h-full w-full">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileX />
          </EmptyMedia>
          <EmptyTitle>No Cards Yet</EmptyTitle>
          <EmptyDescription>
            You haven't created any cards yet. Create some to begin studying.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="flex flex-row justify-center">
          <Button onClick={() => navigate(`/cards/${id}`)}>Add Cards</Button>
          <Button variant="outline" onClick={() => navigate("/")}>
            Home
          </Button>
        </EmptyContent>
      </Empty>
    </>
  );
}

function FlashcardsLoadError({ message, onRetry }) {
  const navigate = useNavigate();

  return (
    <Empty className="h-full w-full">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FileX />
        </EmptyMedia>
        <EmptyTitle>Could Not Load Cards</EmptyTitle>
        <EmptyDescription>
          {message || "Something went wrong while loading this deck."}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="flex flex-row justify-center">
        <Button onClick={onRetry}>Try Again</Button>
        <Button variant="outline" onClick={() => navigate("/")}>
          Home
        </Button>
      </EmptyContent>
    </Empty>
  );
}

function FinishedStudying() {
  const navigate = useNavigate();
  return (
    <>
      <Empty className="h-full w-full">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <PartyPopper />
          </EmptyMedia>
          <EmptyTitle>Congratulations</EmptyTitle>
          <EmptyDescription>
            You have finished studying for today! Come back later for more
            cards.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={() => navigate("/")}>
            Home
          </Button>
        </EmptyContent>
      </Empty>
    </>
  );
}

export function Flashcards() {
  const navigate = useNavigate();
  const location = useLocation();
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

  // "no-cards", "no-cards-due", "finished", null while studying
  const [emptyState, setEmptyState] = useState(null);
  const [loadError, setLoadError] = useState(null);

  //passing these through the card for score and sentence
  const [sentence, setSentence] = useState(null);

  //live microphone stream from the recording control, used by the card glow
  const [microphoneStream, setMicrophoneStream] = useState(null);

  //best graded pronunciation attempt per card id kept until the card is graded
  const pronunciationRef = useRef(new Map());

  //session state kept in refs so navigation always sees the latest id
  const loadRequestRef = useRef(0);
  const sessionIdRef = useRef(null);
  const sessionPromiseRef = useRef(null);
  const sessionTokenRef = useRef(0);
  const deckLanguageRef = useRef("en");

  const resetSession = () => {
    sessionTokenRef.current += 1;
    sessionPromiseRef.current = null;

    if (sessionIdRef.current != null) {
      const sessionId = sessionIdRef.current;
      sessionIdRef.current = null;
      window.api
        .endSession(sessionId)
        .catch((error) => console.error("failed to end session", error));
    }
  };

  const startSession = (deckId, language) => {
    if (sessionIdRef.current != null) {
      return Promise.resolve(sessionIdRef.current);
    }

    if (sessionPromiseRef.current) {
      return sessionPromiseRef.current;
    }

    const token = sessionTokenRef.current;
    const request = window.api
      .startSession({ deckId, language })
      .then(async (session) => {
        const rawId = session?.lastInsertRowid ?? session?.sessionId;
        const sessionId = rawId == null ? null : Number(rawId);

        if (sessionId == null || Number.isNaN(sessionId)) {
          throw new Error("Could not start study session.");
        }

        if (token !== sessionTokenRef.current) {
          await window.api
            .endSession(sessionId)
            .catch((error) =>
              console.error("failed to end stale session", error),
            );
          return null;
        }

        sessionIdRef.current = sessionId;
        return sessionId;
      })
      .catch((error) => {
        console.error("failed to start study session", error);
        return null;
      })
      .finally(() => {
        if (sessionPromiseRef.current === request) {
          sessionPromiseRef.current = null;
        }
      });

    sessionPromiseRef.current = request;
    return request;
  };

  const ensureSession = async () => {
    if (sessionIdRef.current != null) return sessionIdRef.current;

    if (sessionPromiseRef.current) {
      const pendingSessionId = await sessionPromiseRef.current;
      if (pendingSessionId != null) return pendingSessionId;
    }

    return startSession(deckid, deckLanguageRef.current);
  };

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle(`Practicing ${deckName}`);
      window.api.updateTitleType("flashcards");
    }
  }, [deckName]);

  //end the session if the screen is left before the wrap up page ends it
  useEffect(() => {
    return () => {
      resetSession();
    };
  }, []);

  const loadCards = async (deck_id, redoCardIds) => {
    const requestId = ++loadRequestRef.current;
    const isStale = () => requestId !== loadRequestRef.current;

    setLoading(true);
    setLoadError(null);

    try {
      //get the deck first to see if its universal
      const deck = await window.api.selectDeck(deck_id);
      if (isStale()) return;

      if (!deck) {
        setCards([]);
        setDeckName("");
        setEmptyState("no-cards");
        return;
      }

      const matchedLanguage = LANGUAGES.find(
        (lang) => lang.code == deck.language,
      );
      const languageCode = matchedLanguage?.code || deck.language || "en";
      deckLanguageRef.current = languageCode;

      if (matchedLanguage) {
        setSelectedLanguage(matchedLanguage);
      } else {
        setSelectedLanguage({ code: languageCode, name: "unknown" });
      }

      //building a redo cards based off personalization and already done cards.
      const redoIds = Array.isArray(redoCardIds) ? redoCardIds : [];
      let studyCards = [];

      if (redoIds.length > 0) {
        const allDeckCards = await window.api.getCardsFromDeck(deck_id);
        if (isStale()) return;

        const cardsById = new Map(
          (Array.isArray(allDeckCards) ? allDeckCards : []).map((card) => [
            card.id,
            card,
          ]),
        );
        studyCards = redoIds
          .map((cardId) => cardsById.get(cardId))
          .filter(Boolean);
      } else {
        const loadedCards = await window.api.getPersonalizedCards({
          id: deck_id,
          amount: resolveStudyAmount(deck.study_amount),
        });
        if (isStale()) return;

        studyCards = Array.isArray(loadedCards) ? loadedCards : [];
      }
      setCards(studyCards);

      if (studyCards.length > 0) {
        setEmptyState(null);
      } else {
        //no due cards can mean "empty deck", "finished today", or "nothing due today"
        const allDeckCards = await window.api.getCardsFromDeck(deck_id);
        if (isStale()) return;

        const deckHasCards =
          Array.isArray(allDeckCards) && allDeckCards.length > 0;

        if (!deckHasCards) {
          setEmptyState("no-cards");
        } else if (isStudyDayToday(deck.study_dates)) {
          //a card studied today means today's due cards were completed
          const startOfToday = Math.floor(
            new Date().setHours(0, 0, 0, 0) / 1000,
          );
          const studiedToday = allDeckCards.some(
            (card) => card.last_studied >= startOfToday,
          );
          setEmptyState(studiedToday ? "finished" : "no-cards-due");
        } else {
          setEmptyState("no-cards-due");
        }
      }

      if (isStale()) return;

      setCurrentCard(0);
      setDeckName(deck.name || "");

      if (studyCards.length > 0) {
        startSession(deck_id, languageCode);
      }
    } catch (error) {
      if (isStale()) return;

      console.error("failed to load flashcards", error);
      setCards([]);
      setDeckName("");
      setEmptyState(null);
      setLoadError(error?.message ?? String(error));
    } finally {
      if (!isStale()) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    //switching decks should not reuse the previous study session
    resetSession();
    pronunciationRef.current.clear();

    loadCards(deckid, location.state?.redoCardIds);

    return () => {
      loadRequestRef.current += 1;
    };
  }, [deckid]);

  //keep the active index inside the loaded cards
  useEffect(() => {
    if (currentCard > cards.length - 1) {
      setCurrentCard(Math.max(cards.length - 1, 0));
    }
  }, [cards.length, currentCard]);

  const handleCardStep = (step) => {
    //any cardstep resets sentence
    setSentence(null);

    if (step === "next") {
      nextCard();
    } else if (step === "prev") {
      previousCard();
    }
  };

  const previousCard = () => {
    if (currentCard > 0) {
      setCurrentCard((prev) => prev - 1);
    } else if (cards.length > 0) {
      setCurrentCard(cards.length - 1);
    }
  };

  const nextCard = () => {
    if (currentCard < cards.length - 1) {
      setCurrentCard((prev) => prev + 1);
    } else {
      //wrap up session here
      navigate(`/wrapup/${deckid}`, {
        state: {
          sessionId: sessionIdRef.current,
          cardIds: cards.map((card) => card.id),
        },
      });
    }
  };

  const recordPractice = async (selfCorrect) => {
    const card = cards[currentCard];

    //never record against a card that no longer exists
    if (!card?.id) return false;

    //if there is pronunciation it uses the best one to add to card grading.
    const bestPronunciation = pronunciationRef.current.get(card.id);
    const correct = bestPronunciation
      ? selfCorrect && bestPronunciation.passed
      : selfCorrect;

    try {
      //wait for session started on practice load so the session time includes time spent on first card
      const sessionId = await ensureSession();

      const result = await window.api.recordCardReview({
        cardId: card.id,
        correct,
        sessionId,
        deckId: deckid,
        language: deckLanguageRef.current,
      });

      if (result?.sessionId == null) {
        throw new Error("Could not save card review.");
      }

      sessionIdRef.current = result.sessionId;
      return true;
    } catch (error) {
      console.error("failed to record card review", error);
      toast.add({
        title: "Could not save card review",
        description: error?.message ?? String(error),
        type: "error",
      });
      return false;
    }
  };

  const handlePronunciation = (cardId, pronunciation) => {
    if (!cardId || !pronunciation?.success) return;

    const data = pronunciation.data;

    //if the target phonemes could not be determined, don't grade the card
    if (!data || data.graded === false || data.score == null) return;

    const passed = data.matched ?? data.score >= 0.45;
    const previous = pronunciationRef.current.get(cardId);

    //keep the best pronunciation score.
    const isBetter =
      !previous ||
      (passed && !previous.passed) ||
      (passed === previous.passed && data.score > previous.score);

    if (isBetter) {
      pronunciationRef.current.set(cardId, {
        passed,
        score: data.score,
        result: pronunciation,
      });
    }
  };

  if (loading) {
    return <p>loading cards...</p>;
  }

  if (loadError) {
    return (
      <FlashcardsLoadError
        message={loadError}
        onRetry={() => loadCards(deckid)}
      />
    );
  }

  const activeCard = cards[currentCard];

  if (cards.length === 0) {
    if (emptyState === "finished") {
      return <FinishedStudying />;
    }
    if (emptyState === "no-cards-due") {
      return <NoCardsDueToday />;
    }
    return <EmptyFlashcards id={deckid} />;
  }

  if (!activeCard) {
    return <EmptyFlashcards id={deckid} />;
  }

  return (
    <VoiceBeam stream={microphoneStream} className="h-full w-full">
      <Card
        key={activeCard.id}
        front={activeCard.word}
        back={activeCard.translation}
        cardStep={handleCardStep}
        correct={recordPractice}
        language={selectedLanguage.code}
        sentence={sentence}
      />
      <CardControls
        selectedLanguageCode={selectedLanguage.code}
        selectedLanguage={selectedLanguage.name}
        word={activeCard.word}
        onPronunciation={(pronunciation) =>
          handlePronunciation(activeCard.id, pronunciation)
        }
        onSentenceGenerated={setSentence}
        onMicrophoneStream={setMicrophoneStream}
      />
    </VoiceBeam>
  );
}
