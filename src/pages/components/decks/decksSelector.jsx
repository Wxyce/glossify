import { useEffect, useState } from "react";

import DeckCard from "./deckCard";
import CreateDeckModal from "./createDeckModal";

export default function DecksSelect({}) {
  const [decks, setDecks] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);

  const handleModalCLose = async (name, language) => {
    if (name && language) {
      try {
        await window.api.createDeck({ name, language });

        const updatedDecks = await window.api.getDecks();
        setDecks(updatedDecks);
      } catch (error) {
        console.log("error in creating card in the decks sel: ", error);
        throw error;
      }
    }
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
      {decks.map((deck) => (
        <DeckCard />
      ))}
      <CreateDeckModal isOpen={modalOpen} onClose={handleModalCLose} />
    </>
  );
}
