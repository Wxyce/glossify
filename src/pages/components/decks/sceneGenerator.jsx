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
        count: 5,
        targetLang: selectedLanguage,
        homeLang: homeLanguage,
        existingWords: words,
      });

      let content = "";

      if (response.success) {
        content = response.data?.message?.content;
      } else {
        console.error(response.data);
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
