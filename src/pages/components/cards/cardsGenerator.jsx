import React, { useEffect, useMemo, useState } from "react";

export function CardsGenerator({
  selectedLanguage,
  homeLanguage,
  deckid,
  onGenerate,
}) {
  const [numCards, setNumCards] = useState(2);
  const [userPrompt, setUserPrompt] = useState("general");
  const [loading, setLoading] = useState(false);
  const [existingWords, setExistingWords] = useState([]);

  const createCard = async (card) => {
    await window.api.createCard({
      deck_id: deckid,
      front: card.front,
      back: card.back,
      difficulty: card.difficulty,
    });
  };

  //turning the generated text to database cards
  const createCards = async (cardsJSON) => {
    try {
      const responseData = JSON.parse(cardsJSON);
      const cards = responseData?.flashcards;

      if (!Array.isArray(cards)) return;

      for (const card of cards) {
        await createCard(card);
        console.log("hello bro i exist", card);
      }
    } catch (error) {
      console.error("error creating cards");
    }
  };

  const generateCards = async () => {
    setLoading(true);

    try {
      const cards = await window.api.getCardsFromDeck(deckid);
      setExistingWords(cards);
      const blackListWords = Array.isArray(cards)
        ? cards.map((card) => card.word).filter(Boolean)
        : [];
      console.log("blacklissted words:", blackListWords);

      const response = await window.api.generateFlashCards({
        prompt: userPrompt,
        count: numCards,
        targetLang: selectedLanguage,
        homeLang: homeLanguage,
        existingWords: blackListWords,
      });
      const content = response?.message?.content;

      if (!content) {
        console.log("No response");
        return;
      }

      console.log(content);
      await createCards(content);
      onGenerate();
    } catch (error) {
      console.log(`Ollama error: ${error.message}`);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const quickGenerate = async () => {
    setLoading(true);
    try {
      const cards = await window.api.getCardsFromDeck(deckid);
      setExistingWords(cards);

      //blacklisting words
      const blackListWords = Array.isArray(cards)
        ? cards.map((card) => card.word).filter(Boolean)
        : [];
      console.log("blacklissted words:", blackListWords);

      //using existing cards to generate cards based off them
      const response = await window.api.handleQuickGenerateFlashcards({
        count: numCards,
        targetLang: selectedLanguage,
        homeLang: homeLanguage,
        existingWords: blackListWords,
      });
      const content = response?.message?.content;

      if (!content) {
        console.log("No response");
        return;
      }

      console.log(content);
      await createCards(content);
      onGenerate();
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
      console.log(userPrompt);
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
      <button onClick={quickGenerate} disabled={loading}>
        {loading ? "Generating..." : "Quick Generate"}
      </button>
    </div>
  );
}
