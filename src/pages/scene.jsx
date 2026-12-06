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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedLanguage, setSelectedLanguage] = useState({
    code: "en",
    name: "English",
  });

  const loadDeck = async (deck_id) => {
    setLoading(true);
    setError(null);

    try {
      const deck = await window.api.selectDeck(deck_id);

      if (!deck) {
        setError("Deck not found.");
        return;
      }

      const matchedLanguage = LANGUAGES.find(
        (lang) => lang.code == deck.language,
      );

      //setting deck name
      setDeckName(deck.name || "");

      if (matchedLanguage) {
        setSelectedLanguage(matchedLanguage);
      } else {
        setSelectedLanguage({
          code: deck.language || "en",
          name: "unknown",
        });
      }
    } catch (err) {
      console.error("failed to load scene deck", err);
      setError("Could not load this deck.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeck(deckid);
  }, [deckid]);

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle(`Practicing Senario ${deckName}`);
      window.api.updateTitleType("scene");
    }
  }, [deckName]);

  if (loading) {
    return <p>loading scene...</p>;
  }

  if (error) {
    return (
      <>
        <button onClick={() => navigate("/")}>Decks</button>
        <p>{error}</p>
      </>
    );
  }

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
