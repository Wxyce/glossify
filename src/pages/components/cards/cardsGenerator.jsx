import React, { useEffect, useState } from "react";

import { generateFlashCards } from "../../../services/ollama";

export function CardsGenerator({ selectedLanguage, homeLanguage, onGenerate }) {
  const [numCards, setNumCards] = useState(2);
  const [userPrompt, setUserPrompt] = useState("general");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [loading, setLoading] = useState(false);

  async function buildSystemPrompt() {
    const flashPrompt = await window.api.readFlashcardPrompt();

    if (!flashPrompt.success) {
      throw new Error(flashPrompt.error);
    }

    return (
      flashPrompt.data +
      `Amount:${numCards}\nTarget Language:${selectedLanguage.name}.\nHome language:${homeLanguage.name}`
    );
  }

  const generateCards = async () => {
    setLoading(true);

    try {
      const nextPrompt = await buildSystemPrompt();
      setSystemPrompt(nextPrompt);

      const response = await generateFlashCards(userPrompt, nextPrompt);
      const content = response?.message?.content;

      if (!content) {
        console.log("No response");
        return;
      }

      console.log(content);
      onGenerate(content);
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
    buildSystemPrompt()
      .then(setSystemPrompt)
      .catch((error) => console.log(error.message));
  }, [selectedLanguage, homeLanguage, userPrompt, numCards]);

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
      <textarea value={systemPrompt} readOnly />
    </div>
  );
}
