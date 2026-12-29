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
import { toast } from "@/components/ui/toast";

export default function DeckDeleteModal({
  open,
  onOpenChange,
  deckId,
  deckName,
  onUpdate,
  selectedLanguage,
}) {
  const handleDeckDelete = async () => {
    try {
      await window.api.deleteDeck(deckId);
      onUpdate?.();
      onOpenChange(false);
    } catch (error) {
      console.log("error in deleting card in the decks sel: ", error);
      toast.add({
        title: "Error deleting deck.",
        description: error?.message ?? String(error),
        type: "error",
      });
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Are you sure?</DialogTitle>
            <DialogDescription>
              You are about to delete{" "}
              <span className="font-bold">{`${deckName} (${selectedLanguage})`}</span>{" "}
              this action cannot be undone.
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
