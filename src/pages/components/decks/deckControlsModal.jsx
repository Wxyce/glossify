import { useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";

import { CardsGenerator } from "../cards/cardsGenerator";
import { LANGUAGES } from "../../../constants/languages";
import { SceneGenerator } from "./sceneGenerator";

export default function DeckControlsModal({ deckId, isOpen, onClose }) {
  const navigate = useNavigate();

  const [nameFill, setNameFill] = useState("");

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

  useEffect(() => {
    if (!isOpen) return;
    loadDeck();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <>
      <div>
        <input
          type="text"
          value={nameFill}
          onChange={(event) => setNameFill(event.target.value)}
          placeholder="deck name"
        ></input>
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
        <SceneGenerator
          selectedLanguage={selectedLanguage.name}
          homeLanguage={homeLanguage.name}
          deckid={deckId}
          onGenerate={() => {
            console.log("done generating.");
          }}
        />
        <button onClick={() => onClose()}>Cancel</button>
      </div>
    </>
  );
}
