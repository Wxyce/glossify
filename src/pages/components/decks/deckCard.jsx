import { useNavigate } from "react-router-dom";

import DeckControlsModal from "./deckControlsModal";
import { useState } from "react";

export default function DeckCard({ deck, onUpdate }) {
  //const navigate = useNavigate();

  const [modalOpen, setModalOpen] = useState(false);

  const handleDeckDelete = async () => {
    try {
      await window.api.deleteDeck(deck?.id);
      onUpdate();
    } catch (error) {
      console.log("error in deleting card in the decks sel: ", error);
      throw error;
    }
  };

  const modalClose = () => {
    setModalOpen(false);
  };

  return (
    <>
      <div>
        <h1>{deck?.name}</h1>
        <h1>{deck?.language}</h1>
        <h1>{deck?.id}</h1>
        <button
          onClick={() => {
            setModalOpen(true);
          }}
        >
          stuff (it will be the deck itself)
        </button>
        <DeckControlsModal
          deckId={deck?.id}
          isOpen={modalOpen}
          onClose={modalClose}
        />
        <button onClick={handleDeckDelete}>delete deck</button>
      </div>
    </>
  );
}
