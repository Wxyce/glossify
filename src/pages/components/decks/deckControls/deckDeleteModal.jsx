import { useEffect, useState } from "react";

import { LANGUAGES } from "../../../../constants/languages";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { HoldDelete } from "@/components/ui/HoldDelete";

export default function DeckDeleteModal({
  open,
  onOpenChange,
  deckId,
  deckName,
  onUpdate,
}) {
  const [selectedLanguage, setSelectedLanguage] = useState({
    code: "en",
    name: "English",
  });

  const loadDeck = async () => {
    const deck = await window.api.selectDeck(deckId);
    console.log(deck);

    const matchedLanguage = LANGUAGES.find(
      (lang) => lang.code == deck.language,
    );

    if (matchedLanguage) {
      setSelectedLanguage(matchedLanguage);
    } else {
      setSelectedLanguage({ code: deck.language, name: "unknown" });
    }
  };

  const handleDeckDelete = async () => {
    try {
      await window.api.deleteDeck(deckId);
      onUpdate?.();
      onOpenChange(false);
    } catch (error) {
      console.log("error in deleting card in the decks sel: ", error);
      throw error;
    }
  };

  useEffect(() => {
    if (!open) return;
    loadDeck();
  }, [open, deckId]);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Are you sure?</DialogTitle>
            <DialogDescription>
              You are about to delete {deckName}, this action cannot be undone.
            </DialogDescription>
            <DialogFooter className="flex justify-start">
              <DialogClose render={<Button variant="outline">Cancel</Button>} />
              <HoldDelete onDelete={handleDeckDelete} />
            </DialogFooter>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </>
  );
}
