import { useEffect, useState } from "react";

import { LANGUAGES } from "../../../../constants/languages";
import {
  DrawerTitle,
  DrawerDescription,
  DrawerHeader,
  DrawerFooter,
  DrawerClose,
  DrawerContent,
  Drawer,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { toast } from "@/components/ui/toast";

export default function DeckControlsModal({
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

  //input states
  const [nameInput, setNameInput] = useState(deckName || "");
  const [cardsPerDay, setCardsPerDay] = useState(3);
  const [studyDays, setStudyDays] = useState([]);
  const [studyDaysText, setStudyDaysText] = useState("Repeat Never");

  //error states
  const [errors, setErrors] = useState({});

  const loadDeck = async () => {
    const deck = await window.api?.selectDeck?.(deckId);
    if (!deck) return;

    //setting the selected language
    const matchedLanguage = LANGUAGES.find(
      (lang) => lang.code == deck.language,
    );

    if (matchedLanguage) {
      setSelectedLanguage(matchedLanguage);
    } else {
      setSelectedLanguage({ code: deck.language, name: "unknown" });
    }

    //setting the cards per day from the deck
    if (deck.study_amount) {
      setCardsPerDay(deck.study_amount);
    }

    //setting the study days
    if (deck.study_dates) {
      try {
        const studyDatesArray = JSON.parse(deck.study_dates);

        if (Array.isArray(studyDatesArray)) {
          setStudyDays(studyDatesArray);
          updateDatesText(studyDatesArray);
        }
      } catch (error) {
        console.error("could not parse saved study dates", error);
      }
    }
  };

  //updating deck things
  const renameDeck = async (name) => {
    const rename = await window.api.renameDeck({
      name: name,
      deckId: deckId,
    });
    console.log(rename);
  };

  const changeDeckAmount = async (amount) => {
    const changeAmount = await window.api.updateDeckStudyAmount({
      amount: amount,
      deckId: deckId,
    });
    console.log(changeAmount);
  };

  const changeDeckDates = async (dates) => {
    const changeDates = await window.api.updateDeckStudyDates({
      dates: JSON.stringify(dates),
      deckId: deckId,
    });
    console.log(changeDates);
  };

  const updateDatesText = (newDates) => {
    console.log(newDates);
    setStudyDays(newDates);

    //if theres only one just return the first item
    if (newDates.length == 1) {
      setStudyDaysText(`Repeat ${newDates[0]}`);
    }

    //if theres more than one make sure the last two are and and the rest are comma seperated
    else if (newDates.length > 1) {
      const formatter = new Intl.ListFormat("en", {
        style: "long",
        type: "conjunction",
      });

      //first check for if all weekdays are in there and all weekends are in there to shorten the text
      const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
      const weekends = ["Saturday", "Sunday"];
      const allWeekdays = weekdays.every((item) => newDates.includes(item));
      const allWeekends = weekends.every((item) => newDates.includes(item));

      if (allWeekdays && allWeekends) {
        setStudyDaysText(`Repeat Everyday`);
      } else if (allWeekdays) {
        //all weekdays are selected, so only list the weekends that are also selected
        const selectedWeekends = newDates.filter((item) =>
          weekends.includes(item),
        );
        setStudyDaysText(
          selectedWeekends.length > 0
            ? `Repeat Weekdays, and ${formatter.format(selectedWeekends)}`
            : `Repeat Weekdays`,
        );
      } else if (allWeekends) {
        //all weekends are selected, so only list the weekdays that are also selected
        const selectedWeekdays = newDates.filter((item) =>
          weekdays.includes(item),
        );
        setStudyDaysText(
          selectedWeekdays.length > 0
            ? `Repeat ${formatter.format(selectedWeekdays)}, and Weekends`
            : `Repeat Weekends`,
        );
      } else {
        setStudyDaysText(`Repeat ${formatter.format(newDates)}`);
      }
    }

    //if none is selected then dont repeat
    else {
      setStudyDaysText(`Repeat Never`);
    }
    return;
  };

  const saveEdit = async () => {
    //validate everything first so nothing is partially saved
    const newErrors = {};

    if (!nameInput.trim()) {
      newErrors.name = "Deck name cannot be empty.";
    }

    const amount = Number(cardsPerDay);
    if (
      !String(cardsPerDay).trim() ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      newErrors.cards = "Please enter a valid number.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});

    try {
      //only close the drawer once every save has completed successfully
      await renameDeck(nameInput.trim());
      await changeDeckAmount(amount);
      await changeDeckDates(Array.isArray(studyDays) ? studyDays : []);

      onOpenChange(false);
      onUpdate?.();
    } catch (error) {
      toast.add({
        type: "error",
        description: "Could not save changes. Please try again.",
      });
      setErrors({ save: "Could not save changes. Please try again." });
      throw new Error("error saving deck", error);
    }
    toast.add({
      type: "success",
      description: "Saved changes to deck.",
    });
  };

  useEffect(() => {
    loadDeck();
  }, [deckId]);

  return (
    <>
      <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="right">
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Editing - {deckName}</DrawerTitle>
            <DrawerDescription>
              Edit the main components of your deck here.
            </DrawerDescription>
          </DrawerHeader>
          <FieldGroup className="p-4">
            <Field>
              <FieldLabel>Deck Name</FieldLabel>
              <Input
                placeholder={"Enter a new name"}
                autoComplete="off"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
              ></Input>
              {errors.name && <FieldError>{errors.name}</FieldError>}
            </Field>
            <Field>
              <FieldLabel>Cards per day</FieldLabel>
              <Input
                placeholder="3"
                autoComplete="off"
                value={cardsPerDay}
                onChange={(e) => setCardsPerDay(e.target.value)}
              ></Input>
              {errors.cards && <FieldError>{errors.cards}</FieldError>}
            </Field>
            <Field>
              <FieldLabel>{studyDaysText}</FieldLabel>
              <ToggleGroup
                variant="outline"
                value={studyDays}
                multiple
                onValueChange={updateDatesText}
                className="flex justify-between"
              >
                <ToggleGroupItem value="Sunday">S</ToggleGroupItem>
                <ToggleGroupItem value="Monday">M</ToggleGroupItem>
                <ToggleGroupItem value="Tuesday">T</ToggleGroupItem>
                <ToggleGroupItem value="Wednesday">W</ToggleGroupItem>
                <ToggleGroupItem value="Thursday">T</ToggleGroupItem>
                <ToggleGroupItem value="Friday">F</ToggleGroupItem>
                <ToggleGroupItem value="Saturday">S</ToggleGroupItem>
              </ToggleGroup>
            </Field>
            {errors.save && <FieldError>{errors.save}</FieldError>}
          </FieldGroup>
          <DrawerFooter>
            <Button type="submit" onClick={saveEdit}>
              Save
            </Button>
            <DrawerClose render={<Button variant="outline">Cancel</Button>} />
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
}
