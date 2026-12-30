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
import { DEFAULT_STUDY_AMOUNT, resolveStudyAmount } from "@/lib/study";

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const VALID_WEEKDAYS = new Set(WEEKDAYS);

function parseStudyDates(value) {
  if (typeof value !== "string") return null;

  try {
    const dates = JSON.parse(value);

    if (!Array.isArray(dates)) return null;
    if (dates.some((day) => !VALID_WEEKDAYS.has(day))) return null;

    return [...new Set(dates)];
  } catch {
    return null;
  }
}

function formatStudyDaysText(newDates) {
  if (newDates.length === 1) return `Repeat ${newDates[0]}`;
  if (newDates.length === 0) return "Repeat Never";

  const formatter = new Intl.ListFormat("en", {
    style: "long",
    type: "conjunction",
  });

  const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  const weekends = ["Saturday", "Sunday"];
  const allWeekdays = weekdays.every((item) => newDates.includes(item));
  const allWeekends = weekends.every((item) => newDates.includes(item));

  if (allWeekdays && allWeekends) return "Repeat Everyday";

  if (allWeekdays) {
    const selectedWeekends = newDates.filter((item) => weekends.includes(item));
    return selectedWeekends.length > 0
      ? `Repeat Weekdays, and ${formatter.format(selectedWeekends)}`
      : "Repeat Weekdays";
  }

  if (allWeekends) {
    const selectedWeekdays = newDates.filter((item) => weekdays.includes(item));
    return selectedWeekdays.length > 0
      ? `Repeat ${formatter.format(selectedWeekdays)}, and Weekends`
      : "Repeat Weekends";
  }

  return `Repeat ${formatter.format(newDates)}`;
}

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
  const [cardsPerDay, setCardsPerDay] = useState(DEFAULT_STUDY_AMOUNT);
  const [studyDays, setStudyDays] = useState([]);
  const [studyDaysText, setStudyDaysText] = useState("Repeat Never");

  //loading
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [loadedDeckId, setLoadedDeckId] = useState(null);

  //error states
  const [errors, setErrors] = useState({});

  const updateDatesText = (newDates) => {
    const dates = Array.isArray(newDates) ? newDates : [];
    setStudyDays(dates);
    setStudyDaysText(formatStudyDaysText(dates));
  };

  const saveEdit = async () => {
    //do not save until the real deck settings have loaded
    if (isLoading || isSaving || loadError || loadedDeckId !== deckId) {
      return;
    }

    //validate everything first so nothing is partially saved
    const newErrors = {};

    if (!nameInput.trim()) {
      newErrors.name = "Deck name cannot be empty.";
    }

    const amount = Number(cardsPerDay);
    if (
      !String(cardsPerDay).trim() ||
      !Number.isInteger(amount) ||
      amount <= 0
    ) {
      newErrors.cards = "Please enter a valid number.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsSaving(true);

    try {
      //only close the drawer once every save has completed successfully
      await window.api.updateDeck({
        id: deckId,
        name: nameInput.trim(),
        amount: amount,
        studyDates: studyDays,
      });

      onOpenChange(false);
      onUpdate?.();
      toast.add({
        title: "Saved changes to deck.",
        type: "success",
      });
    } catch (error) {
      console.error("could not save deck", error);
      toast.add({
        title: "Could not save changes. Please try again.",
        type: "error",
      });
      setErrors({ save: "Could not save changes. Please try again." });
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    setIsLoading(true);
    setLoadError(null);
    setLoadedDeckId(null);
    setErrors({});

    //placeholders while loading.
    setNameInput(deckName || "");
    setCardsPerDay(DEFAULT_STUDY_AMOUNT);
    setStudyDays([]);
    setStudyDaysText("Repeat Never");

    const loadDeck = async () => {
      try {
        const deck = await window.api.selectDeck(deckId);

        if (cancelled) return;
        if (!deck) {
          throw new Error("Deck not found.");
        }

        const studyDates = parseStudyDates(deck.study_dates);
        if (studyDates === null) {
          throw new Error("Deck study days could not be read.");
        }

        //setting the selected language
        const matchedLanguage = LANGUAGES.find(
          (lang) => lang.code === deck.language,
        );
        setSelectedLanguage(
          matchedLanguage ?? { code: deck.language, name: "unknown" },
        );

        setNameInput(deck.name ?? "");
        setCardsPerDay(String(resolveStudyAmount(deck.study_amount)));
        setStudyDays(studyDates);
        setStudyDaysText(formatStudyDaysText(studyDates));
        setLoadedDeckId(deckId);
      } catch (error) {
        if (cancelled) return;

        console.error("could not load deck", error);
        const message = error?.message ?? String(error);
        setLoadError(message);
        toast.add({
          title: "Could not load deck settings",
          description: message,
          type: "error",
        });
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    loadDeck();

    return () => {
      cancelled = true;
    };
  }, [open, deckId, deckName]);

  const controlsDisabled = isLoading || isSaving || Boolean(loadError);
  const saveDisabled = controlsDisabled || loadedDeckId !== deckId;

  return (
    <>
      <Drawer
        open={open}
        onOpenChange={(nextOpen) => {
          if (isSaving) return;
          onOpenChange(nextOpen);
        }}
        swipeDirection="right"
      >
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Editing - {deckName}</DrawerTitle>
            <DrawerDescription>
              Edit the main components of your deck here.
            </DrawerDescription>
          </DrawerHeader>
          <FieldGroup className="p-4">
            {isLoading && (
              <p className="text-sm text-muted-foreground shimmer">
                Loading deck settings...
              </p>
            )}
            {loadError && (
              <FieldError>Could not load deck settings: {loadError}</FieldError>
            )}
            <Field>
              <FieldLabel>Deck Name</FieldLabel>
              <Input
                placeholder={"Enter a new name"}
                autoComplete="off"
                value={nameInput}
                disabled={controlsDisabled}
                onChange={(e) => setNameInput(e.target.value)}
              ></Input>
              {errors.name && <FieldError>{errors.name}</FieldError>}
            </Field>
            <Field>
              <FieldLabel>Cards per day</FieldLabel>
              <Input
                placeholder={String(DEFAULT_STUDY_AMOUNT)}
                autoComplete="off"
                value={cardsPerDay}
                disabled={controlsDisabled}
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
                disabled={controlsDisabled}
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
            <Button type="submit" onClick={saveEdit} disabled={saveDisabled}>
              {isSaving ? "Saving..." : "Save"}
            </Button>
            <DrawerClose
              render={
                <Button variant="outline" disabled={isSaving}>
                  Cancel
                </Button>
              }
            />
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
}
