import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
import { FileX, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";

function EmptyFlashcards(id) {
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
            You have finished studying for today! Come back tomorrow for more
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
  //whether the deck has any cards at all, so "no cards due" and "empty deck" can be told apart
  const [hasDeckCards, setHasDeckCards] = useState(false);

  //passing these through the card for score and sentence
  const [sentence, setSentence] = useState(null);

  //live microphone stream from the recording control, used by the card glow
  const [microphoneStream, setMicrophoneStream] = useState(null);

  //best graded pronunciation attempt per card id kept until the card is graded
  const pronunciationRef = useRef(new Map());

  //session state kept in refs so lazy creation and navigation always see the latest id
  const sessionIdRef = useRef(null);
  const sessionPromiseRef = useRef(null);
  const deckLanguageRef = useRef("en");

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle(`Practicing ${deckName}`);
      window.api.updateTitleType("flashcards");
    }
  }, [deckName]);

  //only start a study session once the user actually answers a card
  const ensureSession = async () => {
    if (sessionIdRef.current != null) return sessionIdRef.current;

    if (!sessionPromiseRef.current) {
      sessionPromiseRef.current = window.api
        .startSession({
          deckId: deckid,
          language: deckLanguageRef.current,
        })
        .then((session) => {
          const id = session?.lastInsertRowid ?? null;
          sessionIdRef.current = id;
          return id;
        })
        .finally(() => {
          sessionPromiseRef.current = null;
        });
    }

    return sessionPromiseRef.current;
  };

  //end the session if the screen is left before the wrap up page ends it
  useEffect(() => {
    return () => {
      if (sessionIdRef.current != null) {
        window.api
          .endSession(sessionIdRef.current)
          .catch((error) => console.error("failed to end session", error));
      }
    };
  }, []);

  const loadCards = async (deck_id) => {
    setLoading(true);

    try {
      //get the deck first to see if its universal
      const deck = await window.api.selectDeck(deck_id);

      if (!deck) {
        setCards([]);
        setDeckName("");
        setHasDeckCards(false);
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

      //study_amount is the DB column; fall back to a full session when unset
      const configuredAmount = Number(deck.study_amount);
      const studyAmount =
        Number.isFinite(configuredAmount) && configuredAmount > 0
          ? configuredAmount
          : 5;

      const loadedCards = await window.api.getPersonalizedCards({
        id: deck_id,
        amount: studyAmount,
      });

      const studyCards = Array.isArray(loadedCards) ? loadedCards : [];
      setCards(studyCards);

      //no due cards can mean "all done for today" or "this deck is empty"
      let deckHasCards = studyCards.length > 0;
      if (!deckHasCards) {
        const allDeckCards = await window.api.getCardsFromDeck(deck_id);
        deckHasCards = Array.isArray(allDeckCards) && allDeckCards.length > 0;
      }
      setHasDeckCards(deckHasCards);

      setCurrentCard(0);
      setDeckName(deck.name || "");
    } catch (error) {
      console.error("failed to load flashcards", error);
      setCards([]);
      setHasDeckCards(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    //switching decks should not reuse the previous study session
    if (sessionIdRef.current != null) {
      window.api
        .endSession(sessionIdRef.current)
        .catch((error) => console.error("failed to end session", error));
    }

    sessionIdRef.current = null;
    sessionPromiseRef.current = null;
    pronunciationRef.current.clear();

    loadCards(deckid);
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
        state: { sessionId: sessionIdRef.current },
      });
    }
  };

  const recordPractice = async (selfCorrect) => {
    const card = cards[currentCard];

    //never record against a card that no longer exists
    if (!card?.id) return;

    //if there is pronunciation it uses the best one to add to card grading.
    const bestPronunciation = pronunciationRef.current.get(card.id);
    const correct = bestPronunciation
      ? selfCorrect && bestPronunciation.passed
      : selfCorrect;

    //update cards stats before recording the session
    try {
      await window.api.updateCardStudy({ id: card.id, correct: correct });
    } catch (error) {
      console.error("failed to update card study", error);
    }

    //when there is a session record it
    try {
      const activeSessionId = await ensureSession();
      if (activeSessionId == null) return;

      await window.api.recordPractice({
        sessionId: activeSessionId,
        correct: correct,
      });
    } catch (error) {
      console.error("failed to record practice", error);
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

  const activeCard = cards[currentCard];

  if (cards.length === 0) {
    return hasDeckCards ? (
      <FinishedStudying />
    ) : (
      <EmptyFlashcards id={deckid} />
    );
  }

  if (!activeCard) {
    return <EmptyFlashcards></EmptyFlashcards>;
  }

  return (
    <VoiceBeam stream={microphoneStream} className="h-full w-full">
      <Card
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
