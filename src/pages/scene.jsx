import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { SceneGenerator } from "./components/scene/sceneGenerator";

import { LANGUAGES } from "../constants/languages";
import { SceneUI } from "./components/scene/sceneUI";
import { toast } from "@/components/ui/toast";

function parseJson(content) {
  if (typeof content === "object" && content !== null) return content;
  if (typeof content !== "string") return null;
  const cleaned = content
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "");
  try {
    return JSON.parse(cleaned);
  } catch (error) {
    return null;
  }
}

function getErrorDescription(error, fallback = "Please try again.") {
  if (typeof error === "string" && error.trim()) return error;
  if (error?.message) return String(error.message);
  return fallback;
}

export function Scene() {
  const navigate = useNavigate();
  const { deckid } = useParams();
  const [deckName, setDeckName] = useState("");
  //const [prompt, setPrompt] = useState("");
  const [dialogLength, setDialogLength] = useState(5);
  const [dialog, setDialog] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [homeLanguage, setHomeLanguage] = useState("English");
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

  const generateScene = async (prompt) => {
    setGenerating(true);

    try {
      const cards = await window.api.getCardsFromDeck(deckid);
      const words = Array.isArray(cards)
        ? cards.map((card) => card.word).filter(Boolean)
        : [];
      console.log("words:", words);

      const response = await window.api.handleSceneGeneration({
        prompt: prompt,
        count: dialogLength,
        targetLang: selectedLanguage.name,
        homeLang: homeLanguage,
        existingWords: words,
      });

      let content = response.data;

      if (!response?.success) {
        console.error("scene generation failed", response?.data);
        toast.add({
          title: "Error generating scene.",
          description: getErrorDescription(response?.data),
          type: "error",
        });
        return;
      }

      const parsed = parseJson(content?.message?.content);

      if (!Array.isArray(parsed?.dialogue)) {
        toast.add({
          title: "Error parsing scene.",
          description: `AI response could not be parsed. Try again.`,
          type: "error",
        });
        return;
      }

      console.log(parsed);

      setDialog(parsed.dialogue);
    } catch (error) {
      console.error(error);
      toast.add({
        title: "Error generating scene.",
        description: getErrorDescription(error),
        type: "error",
      });
    } finally {
      setGenerating(false);
    }
  };

  const quickGenerateSenario = async () => {
    setGenerating(true);

    try {
      const cards = await window.api.getCardsFromDeck(deckid);
      const words = Array.isArray(cards)
        ? cards.map((card) => card.word).filter(Boolean)
        : [];
      console.log("words:", words);

      const response = await window.api.handleQuickSceneGeneration({
        count: dialogLength,
        targetLang: selectedLanguage.name,
        homeLang: homeLanguage,
        existingWords: words,
      });

      let content = response.data;

      if (!response.success) {
        console.error(response.data);
        toast.add({
          title: "Error generating scene.",
          description: getErrorDescription(response?.data),
          type: "error",
        });
        return;
      }

      const parsed = parseJson(content?.message?.content);

      if (!Array.isArray(parsed?.dialogue)) {
        toast.add({
          title: "Error parsing scene.",
          description: "AI response could not be parsed. Try again.",
          type: "error",
        });
        return;
      }

      console.log(parsed);

      setDialog(parsed.dialogue);
    } catch (error) {
      toast.add({
        title: "Error generating scene.",
        description: getErrorDescription(error),
        type: "error",
      });
      console.error(error);
      return error;
    } finally {
      setGenerating(false);
    }
  };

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
      <SceneUI dialogue={dialog} isGenerating={generating} />
      <SceneGenerator
        selectedLanguage={selectedLanguage.name}
        deckid={deckid}
        onSubmit={generateScene}
        onQuick={quickGenerateSenario}
        dialogLength={dialogLength}
        onDialogLength={setDialogLength}
        generating={generating}
      />
    </>
  );
}
