import React, { useEffect, useMemo, useState } from "react";

function parseJson(content) {
  if (typeof content === "object" && content !== null) return content;
  try {
    return JSON.parse(content);
  } catch (error) {
    return null;
  }
}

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
        count: 15,
        targetLang: selectedLanguage,
        homeLang: homeLanguage,
        existingWords: words,
      });

      let content = response.data;

      if (response.success) {
        const parsed = parseJson(content?.message?.content);
        content = parsed?.dialogue || [];
      } else {
        console.error(response.data);
        content = [];
      }

      console.log(content);

      if (typeof onGenerate === "function") {
        onGenerate(content);
        console.log("from on generate: generated.");
      }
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
