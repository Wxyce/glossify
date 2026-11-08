import { useEffect, useState } from "react";

import { LANGUAGES } from "../../../../constants/languages";
import { RenameInput } from "./deckRename";
import { DeckDelete } from "./deckDelete";
import {
  DrawerTitle,
  DrawerDescription,
  DrawerHeader,
  DrawerFooter,
  DrawerClose,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export default function DeckControlsModal({ deckId, deckName, onUpdate }) {
  const [selectedLanguage, setSelectedLanguage] = useState({
    code: "en",
    name: "English",
  });

  const loadDeck = async () => {
    const deck = await window.api?.selectDeck?.(deckId);
    if (!deck) return;

    const matchedLanguage = LANGUAGES.find(
      (lang) => lang.code == deck.language,
    );

    if (matchedLanguage) {
      setSelectedLanguage(matchedLanguage);
    } else {
      setSelectedLanguage({ code: deck.language, name: "unknown" });
    }
  };

  const renameDeck = async (name) => {
    const rename = await window.api.renameDeck({
      name: name,
      deckId: deckId,
    });
    console.log(rename);
    onUpdate?.();
  };

  const handleDeckDelete = async () => {
    try {
      await window.api.deleteDeck(deckId);
      onUpdate?.();
    } catch (error) {
      console.log("error in deleting card in the decks sel: ", error);
      throw error;
    }
  };

  useEffect(() => {
    loadDeck();
  }, [deckId]);

  return (
    <>
      <DrawerHeader>
        <DrawerTitle>Editing-{deckName}</DrawerTitle>
        <DrawerDescription>
          Edit the main components of your deck here.
        </DrawerDescription>
      </DrawerHeader>
      <RenameInput onNameChanged={renameDeck} />
      <FieldGroup className="p-4">
        <Field>
          <FieldLabel>Deck Name</FieldLabel>
          <Input placeholder="name"></Input>
        </Field>
        <Field>
          <FieldLabel>Cards per day</FieldLabel>
          <Input placeholder="3"></Input>
        </Field>
        <Field>
          <ToggleGroup multiple>
            <ToggleGroupItem>Monday</ToggleGroupItem>
            <ToggleGroupItem>Monday</ToggleGroupItem>
            <ToggleGroupItem>Monday</ToggleGroupItem>
            <ToggleGroupItem>Monday</ToggleGroupItem>
            <ToggleGroupItem>Monday</ToggleGroupItem>
          </ToggleGroup>
        </Field>
      </FieldGroup>
      <DeckDelete onDelete={handleDeckDelete} />
      <DrawerFooter>
        <Button>Save</Button>
        <DrawerClose render={<Button variant="outline" />}>Cancel</DrawerClose>
      </DrawerFooter>
    </>
  );
}
