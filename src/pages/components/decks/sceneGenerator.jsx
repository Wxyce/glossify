import { WavLMForAudioFrameClassification } from "@huggingface/transformers";
import React, { useEffect, useMemo, useState } from "react";

export function SceneGenerator({
  selectedLanguage,
  homeLanguage,
  deckid,
  onGenerate,
}) {
  const [userPrompt, setUserPrompt] = useState("ordering at a resturant");
  const [loading, setLoading] = useState(false);
  const [existingWords, setExistingWords] = useState([]);

  const generateScene = async () => {
    setLoading(true);

    try {
      const cards = await window.api.getCardsFromDeck(deckid);
      setExistingWords(cards);
      const words = Array.isArray(cards)
        ? cards.map((card) => card.word).filter(Boolean)
        : [];
      console.log("words:", words);

      const response = await window.api.handleSceneGeneration({
        prompt: userPrompt,
        count: 14,
        targetLang: selectedLanguage,
        homeLang: homeLanguage,
        existingWords: words,
      });
      const content = response?.message?.content;

      if (!content) {
        console.log("No response");
        return;
      }

      console.log(content);
      onGenerate();
    } catch (error) {
      console.log(`Ollama error: ${error.message}`);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="sceneGenerator">
      <button onClick={generateScene} disabled={loading}>
        {loading ? "Generating..." : "Senario"}
      </button>
    </div>
  );
}
