import { useCallback, useEffect, useState } from "react";

import DeckCard, { DeckCardOverlay } from "./deckCard";
import { useDecksRefresh } from "./decksRefreshContext";
import {
  DndContext,
  closestCenter,
  MouseSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { useDeckFilter } from "./deckfilterContext";

//kept outside the component so the first render of the decks page can show the
//already loaded decks instead of an empty grid while getDecks() is in flight
let cachedDecks = null;

export async function preloadDecks() {
  if (cachedDecks) return cachedDecks;

  try {
    const decks = await window.api.getDecks();
    if (Array.isArray(decks)) {
      cachedDecks = decks;
    }
  } catch (error) {
    console.error("failed to preload decks:", error);
  }

  return cachedDecks;
}

export default function DecksSelect({}) {
  const [decks, setDecks] = useState(() => cachedDecks ?? []);

  const { searchText, languages } = useDeckFilter();

  const filteredDecks = decks.filter((deck) => {
    const matchesSearch = deck?.name
      .toLowerCase()
      .includes(searchText.toLowerCase());
    const matchesLanguage =
      languages.length === 0 || languages.includes(deck.language);

    return matchesSearch && matchesLanguage;
  });

  const [activeId, setActiveId] = useState(null); //holds deck id

  const { revision } = useDecksRefresh();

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
      const oldIndex = filteredDecks.findIndex(
        (item) => String(item.id) === String(active.id),
      );
      const newIndex = filteredDecks.findIndex(
        (item) => String(item.id) === String(over.id),
      );

      //reorder the visible decks
      if (oldIndex !== -1 && newIndex !== -1) {
        const reorderedVisible = arrayMove(filteredDecks, oldIndex, newIndex);

        const visibleIds = new Set(
          filteredDecks.map((deck) => String(deck.id)),
        );
        let visibleIndex = 0;

        const reorderedDecks = decks.map((deck) =>
          visibleIds.has(String(deck.id))
            ? reorderedVisible[visibleIndex++]
            : deck,
        );

        setDecks(reorderedDecks);
        cachedDecks = reorderedDecks;

        const updatedPositions = reorderedDecks.map((deck, index) => ({
          id: deck.id,
          position_id: index + 1,
        }));

        updateDeckPos(updatedPositions);
      }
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

  const updateDecks = useCallback(async () => {
    try {
      const updatedDecks = await window.api.getDecks();
      cachedDecks = updatedDecks;
      setDecks(updatedDecks);
    } catch (error) {
      console.error("failed to load decks:", error);
    }
  }, []);

  useEffect(() => {
    updateDecks();
  }, [updateDecks, revision]);

  const activeCard = decks.find((deck) => String(deck.id) === String(activeId));

  return (
    <>
      {/* <button onClick={() => console.log(decks)}>print decks</button> */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDraggingStart}
        onDragEnd={handleDraggingEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <SortableContext
          items={filteredDecks.map((deck) => String(deck.id))}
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
            {filteredDecks.map((deck) => (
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
    </>
  );
}
