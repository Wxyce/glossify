import { createContext, useContext, useMemo, useState } from "react";
import { toast } from "@/components/ui/toast";
import Papa from "papaparse";
import { useDecksRefresh } from "../decks/decksRefreshContext";

const DecksTransferContext = createContext(null);

export function DecksTransferProvider({ children }) {
  const { refreshDecks } = useDecksRefresh();
  const [activeId, setActiveId] = useState(null);
  const [busy, setBusy] = useState(false);
  //bumped after an import so the cards page refetches its table
  const [revision, setRevision] = useState(0);

  const getCards = async () => {
    if (!activeId) return;

    try {
      const cards = await window.api.getCardsFromDeck(activeId);
      console.log(cards);
      return cards;
    } catch (error) {
      console.warn(error);
      toast.add({
        title: "Error getting cards. Try again.",
        description: error?.message ?? String(error),
        type: "error",
      });
      return [];
    }
  };

  const createCSV = async () => {
    try {
      const cards = await getCards();

      //table heading
      let csv = "front,back\n";

      //the cards now:
      for (let card of cards) {
        const formattedRow = `"${card.word}","${card.translation}"`;
        console.log(formattedRow);
        csv += formattedRow + "\n";
      }

      console.log(csv);

      const saveCSV = await window.api.saveCSV(csv);

      if (!saveCSV) return;

      toast.add({
        title: "Successfully exported the deck.",
        type: "success",
      });
    } catch (error) {
      toast.add({
        title: "Error creating CSV. Try again.",
        description: error?.message ?? String(error),
        type: "error",
      });
      return;
    }
  };

  const getCSV = async () => {
    try {
      const csvContent = window.api.importCSV();
      return csvContent;
    } catch (error) {
      toast.add({
        title: "Error getting CSV. Try again.",
        description: error?.message ?? String(error),
        type: "error",
      });
      return;
    }
  };

  const createCards = async () => {
    try {
      const csvContent = await getCSV();

      if (!csvContent || !csvContent.content) return;

      const parsedCSV = Papa.parse(csvContent.content, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: true,
      });

      console.log(parsedCSV);

      await window.api.createCards({ cards: parsedCSV.data, deckId: activeId });

      setRevision((current) => current + 1);
      refreshDecks();

      toast.add({
        title: "Successfully imported CSV",
        type: "success",
      });
    } catch (error) {
      toast.add({
        title: "Error importing CSV. Try again.",
        description: error?.message ?? String(error),
        type: "error",
      });
      return;
    }
  };

  const exportActiveDeck = async () => {
    console.log("exporting", activeId);
    setBusy(true);
    try {
      await createCSV();
    } catch (error) {
      toast.add({
        title: "Error creating CSV. Try again.",
        description: error?.message ?? String(error),
        type: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const importActiveDeck = async () => {
    console.log("importing", activeId);
    setBusy(true);
    try {
      await createCards();
    } catch (error) {
      toast.add({
        title: "Error importing CSV. try again.",
        description: error?.message ?? String(error),
        type: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const value = useMemo(
    () => ({
      activeId,
      setActiveId,
      busy,
      revision,
      exportActiveDeck,
      importActiveDeck,
    }),
    [activeId, busy, revision, exportActiveDeck, importActiveDeck],
  );

  return (
    <DecksTransferContext.Provider value={value}>
      {children}
    </DecksTransferContext.Provider>
  );
}

export function useDeckTransfer() {
  const context = useContext(DecksTransferContext);

  if (!context) {
    throw new Error(
      "useDeckTransfer must be used inside a DecksTransferProvider",
    );
  }

  return context;
}
