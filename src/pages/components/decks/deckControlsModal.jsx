import { useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";

import { CardsGenerator } from "../cards/cardsGenerator";
import { LANGUAGES } from "../../../constants/languages";
import { RenameInput } from "./deckRename";
import { DeckDelete } from "./deckDelete";

export default function DeckControlsModal({
  deckId,
  isOpen,
  onClose,
  onUpdate,
}) {
  const navigate = useNavigate();

  const [selectedLanguage, setSelectedLanguage] = useState({
    code: "en",
    name: "English",
  });
  const [homeLanguage, setHomeLanguage] = useState({
    code: "en",
    name: "English",
  });

  const loadDeck = async (deck_id) => {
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

  const renameDeck = async (name) => {
    const rename = await window.api.renameDeck({
      name: name,
      deckId: deckId,
    });
    console.log(rename);
    onUpdate();
  };

  const handleDeckDelete = async () => {
    try {
      await window.api.deleteDeck(deckId);
      onUpdate();
    } catch (error) {
      console.log("error in deleting card in the decks sel: ", error);
      throw error;
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    loadDeck();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <>
      <div>
        <RenameInput onNameChanged={renameDeck} />
        <CardsGenerator
          selectedLanguage={selectedLanguage.name}
          homeLanguage={homeLanguage.name}
          deckid={deckId}
          onGenerate={() => {
            console.log("done generating.");
          }}
        />
        <button onClick={() => navigate(`/practice/${deckId}`)}>
          Practice
        </button>
        <button onClick={() => navigate(`/scenario/${deckId}`)}>
          scenario
        </button>
        <DeckDelete onDelete={handleDeckDelete} />
        <button onClick={() => onClose()}>Cancel</button>
      </div>
    </>
  );
}
