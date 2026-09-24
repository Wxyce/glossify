import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import DecksSelect from "./components/decks/decksSelector";
import { SceneGenerator } from "./components/scene/sceneGenerator";

import { LANGUAGES } from "../constants/languages";
import { SceneUI } from "./components/scene/sceneUI";

export function Scene() {
  const navigate = useNavigate();
  const { deckid } = useParams();
  const [deckName, setDeckName] = useState("");
  const [dialogue, setDialogue] = useState([]);

  const [selectedLanguage, setSelectedLanguage] = useState({
    code: "en",
    name: "English",
  });

  const loadDeck = async (deck_id) => {
    const deck = await window.api.selectDeck(deckid);
    console.log(deck);

    const matchedLanguage = LANGUAGES.find(
      (lang) => lang.code == deck.language,
    );

    //setting deck name
    setDeckName(deck.name);

    if (matchedLanguage) {
      setSelectedLanguage(matchedLanguage);
    } else {
      setSelectedLanguage({ code: deck.language, name: "unknown" });
    }
  };

  useEffect(() => {
    loadDeck(deckid);
  }, []);

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle(`Practicing Senario ${deckName}`);
    }
  }, [deckName]);

  return (
    <>
      <button onClick={() => navigate("/")}>Decks</button>
      <SceneGenerator
        selectedLanguage={selectedLanguage.name}
        deckid={deckid}
        onGenerate={(data) => {
          console.log("recieved this dialogue:", data);
          setDialogue(data);
        }}
      />
      <SceneUI dialogue={dialogue} />
    </>
  );
}
