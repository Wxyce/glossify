import React, { useEffect, useState } from "react";

import { generateFlashCards } from "../services/ollama";

export function CardsGenerator({ selectedLanguage , homeLanguage, onGenerate }) {
  const [numCards, setNumCards] = useState(2);
  const [userPrompt, setUserPrompt] = useState("general");
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);

  async function buildPrompt() {
    const flashPrompt = await window.api.readFlashcardPrompt();

    if (!flashPrompt.success) {
      throw new Error(flashPrompt.error);
    }

    return (
      flashPrompt.data +
      `\nTarget Language: ${selectedLanguage}.\n Home language: ${homeLanguage}\nTopic:` +
      userPrompt +
      `\nCard count:${numCards}`
    );
  }

  const generateCards = async () => {
    setLoading(true);

    try {
      const nextPrompt = await buildPrompt();
      setPrompt(nextPrompt);

      const response = await generateFlashCards(nextPrompt);
      const content = response?.message?.content;

      if (!content) {
        console.log("No response");
        return;
      }

      console.log(content);
      onGenerate(content)
    } catch (error) {
      console.log(`Ollama error: ${error.message}`);
      console.error(error);
    } finally {
      setLoading(false);
      
    }
  };

  const promptArea = (event) => {
    if (event.target.value.trim().length === 0) {
      setUserPrompt("general");
    } else {
      setUserPrompt(event.target.value);
    }
  };

  const questionsInput = (event) => {
    if (event.target.value > 1) {
      setNumCards(event.target.value);
    } else {
      setNumCards(2);
    }
  };

  useEffect(() => {
    buildPrompt()
      .then(setPrompt)
      .catch((error) => console.log(error.message));
  }, [selectedLanguage, userPrompt, numCards]);

  return (
    <div id="cardsGenerator">
      <input
        type="number"
        name="numCards"
        id="numCards"
        onChange={questionsInput}
      />
      <textarea onChange={promptArea}></textarea>
      <button onClick={generateCards} disabled={loading}>
        {loading ? "Generating..." : "Generate"}
      </button>
      <textarea value={prompt} readOnly />
    </div>
  );
}
