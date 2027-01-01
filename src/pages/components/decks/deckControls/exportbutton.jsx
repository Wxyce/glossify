import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

export function ExportButton({ deckid }) {
  const getCards = async () => {
    try {
      const cards = await window.api.getCardsFromDeck(deckid);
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

  return (
    <Button
      variant="outline"
      onClick={() => {
        createCSV();
      }}
    >
      Export
    </Button>
  );
}
