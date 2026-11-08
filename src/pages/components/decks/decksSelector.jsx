import { useEffect, useState } from "react";

import DeckCard, { DeckCardOverlay } from "./deckCard";
import CreateDeckModal from "./deckControls/createDeckModal";
import {
  DndContext,
  closestCenter,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";

export default function DecksSelect({}) {
  const [decks, setDecks] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);

  const [activeId, setActiveId] = useState(null); //holds deck id

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
  );

  function handleDraggingStart(event) {
    setActiveId(event.active.id);
  }

  function handleDraggingEnd(event) {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      //getting the old id of the deck then the new position it will be in
      const oldIndex = decks.findIndex(
        (item) => String(item.id) === String(active.id),
      );
      const newIndex = decks.findIndex(
        (item) => String(item.id) === String(over.id),
      );

      const reorderDecks = arrayMove(decks, oldIndex, newIndex);
      setDecks(reorderDecks);

      const updatedPositions = reorderDecks.map((deck, index) => ({
        id: deck.id,
        position_id: index + 1,
      }));

      updateDeckPos(updatedPositions);
    }
    setActiveId(null);
  }

  const updateDeckPos = async (updatedPositions) => {
    try {
      await window.api.updateDeckPosition(updatedPositions);
    } catch (error) {
      console.error("failed to save deck positions in sql:", error);
    }
  };

  const handleModalCLose = async (name, languageCode) => {
    if (!name || !languageCode) {
      setModalOpen(false);
      return;
    }

    try {
      await window.api.createDeck({
        name,
        language: languageCode,
      });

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
    updateDecks();
  }, []);

  const activeCard = decks.find((deck) => String(deck.id) === String(activeId));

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
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDraggingStart}
        onDragEnd={handleDraggingEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <SortableContext
          items={decks.map((deck) => String(deck.id))}
          strategy={rectSortingStrategy}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
              gap: "16px",
              padding: "20px",
            }}
          >
            {decks.map((deck) => (
              <DeckCard
                key={deck.id}
                id={String(deck.id)}
                deck={deck}
                onUpdate={updateDecks}
              />
            ))}
          </div>
        </SortableContext>

        <DragOverlay>
          {activeCard ? <DeckCardOverlay deck={activeCard} /> : null}
        </DragOverlay>
      </DndContext>

      <CreateDeckModal isOpen={modalOpen} onClose={handleModalCLose} />
    </>
  );
}
