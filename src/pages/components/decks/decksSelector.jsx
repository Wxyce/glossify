import { useEffect, useState } from "react";

import DeckCard from "./deckCard";
import CreateDeckModal from "./createDeckModal";
import { DndContext } from "@dnd-kit/core";

export default function DecksSelect({}) {
  const [decks, setDecks] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);

  const handleModalCLose = async (name, languageCode) => {
    if (!name || !languageCode) {
      setModalOpen(false);
      return;
    }

    try {
      await window.api.createDeck({ name, language: languageCode });

      updateDecks();
      setModalOpen(false);
    } catch (error) {
      console.log("error in creating card in the decks sel: ", error);
      throw error;
    }
  };

  const updateDecks = async () => {
    const updatedDecks = await window.api.getDecks();
    setDecks(updatedDecks);
  };

  useEffect(() => {
    async function loadDecks() {
      const decks = await window.api.getDecks();
      setDecks(decks);
    }

    loadDecks();
  }, []);

  return (
    <>
      <button
        onClick={() => {
          console.log(decks);
          setModalOpen(true);
        }}
      >
        create deck
      </button>
      <button onClick={() => console.log(decks)}>print deck</button>
      {decks.map((deck) => (
        <DeckCard key={deck.id} deck={deck} onUpdate={updateDecks} />
      ))}
      <CreateDeckModal isOpen={modalOpen} onClose={handleModalCLose} />
    </>
  );
}
