import DeckControlsModal from "./deckControlsModal";
import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { motion } from "framer-motion";

export default function DeckCard({ id, deck, onUpdate, isOverlay }) {
  const { setNodeRef, attributes, listeners, isDragging } = useSortable({
    id,
  });

  const [modalOpen, setModalOpen] = useState(false);

  const style = {
    padding: "16px",
    backgroundColor: "#00000062",
    boxShadow: isOverlay
      ? "0 10px 15px -3px rgba(0, 0, 0, 0.15)"
      : "0 1px 3px rgba(0,0,0,0.1)",
    cursor: isOverlay ? "grabbing" : "grab",
    height: "100px",
    opacity: isDragging ? 0.3 : 1, // Fade out original while dragging overlay
  };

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

  if (isOverlay) {
    return (
      <div style={style}>
        <h3>{deck?.name}</h3>
        <p>{deck?.language}</p>
      </div>
    );
  }
  return (
    <>
      <motion.div
        layout
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        style={style}
      >
        <h1>{deck?.name}</h1>
        <h1>{deck?.language}</h1>
        <h1>{id}</h1>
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
      </motion.div>
    </>
  );
}
