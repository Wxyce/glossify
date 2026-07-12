import React, { useEffect, useState } from "react";

export function CardsGenerator({ selectedLanguage, homeLanguage, deckid, onGenerate }) {
  const [numCards, setNumCards] = useState(2);
  const [userPrompt, setUserPrompt] = useState("general");
  const [loading, setLoading] = useState(false);

  const [systemPrompt, setSystemPrompt] = useState("");

  useEffect(() => {
    try {
      const result = window.api.readFlashcardPrompt();
      if (result.success) {
        setSystemPrompt(result.data);
      }
    } catch (error) {
      console.error("failure to fetch system prompt: ", error);
    }
  }, []);

  const dynamicPrompt = `${systemPrompt}\nAmount:${numCards}\nTarget Language:${selectedLanguagename}\nHome Language:${homeLanguage.name}`;

  const createCard = (card) => {
    await window.api.createCard({
      deck_id: deckid,
      front: card.front,
      back: card.back,
      difficulty: 1,
    })
  };

  //turning the generated text to database cards
  const createCards = (cardsJSON) => {
    const cards = JSON.parse(cards);

    cards.map(createCard);
  };

  const generateCards = async () => {
    setLoading(true);

    try {
      const response = await window.api.generateFlashCards({
        prompt: userPrompt,
        systemPrompt: dynamicPrompt,
      });
      const content = response?.message?.content;

      if (!content) {
        console.log("No response");
        return;
      }

      console.log(content);
      createCards(content);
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

  return (
    <div id="cardsGenerator">
      <input
        type="number"
        name="numCards"
        id="numCards"
        defaultValue={2}
        onChange={questionsInput}
      />
      <textarea onChange={promptArea}></textarea>
      <button onClick={generateCards} disabled={loading}>
        {loading ? "Generating..." : "Generate"}
      </button>
      <textarea value={dynamicPrompt} readOnly />
    </div>
  );
}
