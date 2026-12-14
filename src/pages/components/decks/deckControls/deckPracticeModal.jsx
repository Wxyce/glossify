import { useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";
import { LANGUAGES } from "../../../../constants/languages";
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function DeckPracticeModal({ deckId, deckName, dueAmount }) {
  const navigate = useNavigate();

  const [selectedLanguage, setSelectedLanguage] = useState({
    code: "en",
    name: "English",
  });

  const loadDeck = async () => {
    const deck = await window.api.selectDeck(deckId);
    console.log(deck);

    const matchedLanguage = LANGUAGES.find(
      (lang) => lang.code == deck.language,
    );

    if (matchedLanguage) {
      setSelectedLanguage(matchedLanguage);
    } else {
      setSelectedLanguage({ code: deck.language, name: "unknown" });
    }
  };

  useEffect(() => {
    loadDeck();
  }, []);

  return (
    <>
      <DialogHeader>
        <DialogTitle>Selected-{deckName}</DialogTitle>
        <DialogDescription>You have {dueAmount} cards due.</DialogDescription>
        <DialogFooter className="flex justify-start">
          <Button
            variant="outline"
            onClick={() => navigate(`/scenario/${deckId}`)}
          >
            Scenario
          </Button>
          <Button onClick={() => navigate(`/practice/${deckId}`)}>
            Practice
          </Button>
        </DialogFooter>
      </DialogHeader>
    </>
  );
}
