import DeckControlsModal from "./deckControlsModal";
import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";

export function DeckCardOverlay({ deck }) {
  const style = {
    padding: "16px",
    backgroundColor: "#00000062",
    boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.15)",
    cursor: "grabbing",
    height: "100px",
  };

  return (
    <div style={style}>
      <h3>{deck?.name}</h3>
      <p>{deck?.language}</p>
    </div>
  );
}

export default function DeckCard({ id, deck, onUpdate, isOverlay }) {
  const {
    setNodeRef,
    attributes,
    listeners,
    isDragging,
    transform,
    transition,
  } = useSortable({
    id,
  });

  const [modalOpen, setModalOpen] = useState(false);

  const style = {
    padding: "16px",
    backgroundColor: "#00000062",
    boxShadow: isOverlay
      ? "0 10px 15px -3px rgba(0, 0, 0, 0.15)"
      : "0 1px 3px rgba(0,0,0,0.1)",
    cursor: "grab",
    height: "100px",
    transform: CSS.Translate.toString(transform),
    transition,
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

  return (
    <>
      <motion.div
        layout={!isDragging}
        animate={{ opacity: isDragging ? 0.3 : 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        style={style}
      >
        <h1>{deck?.name}</h1>
        <h1>{deck?.language}</h1>
        <h1>{id}</h1>
        <button
          onClick={(e) => {
            e.stopPropagation();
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
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleDeckDelete();
          }}
        >
          delete deck
        </button>
      </motion.div>
    </>
  );
}
