import { useRef, useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";

import { Sentence } from "./sentence";
import { Button } from "@/components/ui/button";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { transliterate as tr } from "transliteration";

const DIRECTION = Object.freeze({
  NEXT: "next",
  PREV: "prev",
});

const isButtonFocused = () => document.activeElement?.tagName === "BUTTON";

function TransliteratedFront(front) {
  return (
    <ruby>
      {front} <rp>(</rp>
      <rt>{tr(front)}</rt>
      <rp>)</rp>
    </ruby>
  );
}

export function Card({ front, back, cardStep, correct, sentence, language }) {
  const [flipped, setFlipped] = useState(false);
  const gradingRef = useRef(false);

  //just placeholder hotkeys for flipping etc right now
  // z, x for previous and next respectively
  // space for flipping

  useHotkeys("z", () => handleStepping(DIRECTION.PREV), {
    ignoreEventWhen: isButtonFocused,
  });
  useHotkeys("x", () => handleStepping(DIRECTION.NEXT), {
    ignoreEventWhen: isButtonFocused,
  });
  useHotkeys(
    "space",
    (event) => {
      handleClick(event);
    },
    { ignoreEventWhen: isButtonFocused },
  );

  function handleClick(event) {
    //preventing repeat so if the user holds it wont flash flip
    if (event.repeat) return;

    const next = !flipped;
    setFlipped(next);
  }

  function handleStepping(direction) {
    //checking if its flipped to decide whether it will be grading or just flipping between cards
    if (flipped) {
      handleFlippedGrading(direction);
      return;
    }

    cardStep(direction);
  }

  async function handleFlippedGrading(direction) {
    //ignore repeated keypresses while the answer is being saved
    if (gradingRef.current) return;

    gradingRef.current = true;

    try {
      if (direction === DIRECTION.NEXT) {
        //wait for the answer to be saved before moving on.
        //keep the card flipped so the front of this card never flashes while saving;
        //the new card remounts with flipped reset to false.
        const saved = await correct(true);
        if (saved) cardStep(DIRECTION.NEXT);
        return;
      }
      if (direction === DIRECTION.PREV) {
        const saved = await correct(false);
        if (saved) cardStep(DIRECTION.PREV);
        return;
      }
    } finally {
      gradingRef.current = false;
    }
  }

  return (
    <div className="w-full h-full flex flex-row gap-4 justify-center items-center">
      <Button
        className="fixed left-4"
        variant="outline"
        size="icon"
        onClick={() => handleStepping(DIRECTION.PREV)}
      >
        {flipped ? <X /> : <ChevronLeft />}
      </Button>

      <div
        className="grid w-full max-w-2xl cursor-pointer place-items-center rounded-3xl text-center select-none"
        onClick={handleClick}
      >
        <div
          className={`col-start-1 row-start-1 flex flex-col items-center gap-2 ${
            flipped ? "pointer-events-none" : ""
          }`}
          style={{ opacity: flipped ? 0 : 1 }}
          aria-hidden={flipped}
        >
          <h1 className="text-2xl">
            {["zh", "ja", "ko"].includes(language)
              ? TransliteratedFront(front)
              : front}
          </h1>
          {sentence && (
            <Sentence base={sentence.base} translated={sentence.translated} />
          )}
        </div>

        <div
          className={`col-start-1 row-start-1 flex flex-col items-center gap-2 ${
            flipped ? "" : "pointer-events-none"
          }`}
          style={{ opacity: flipped ? 1 : 0 }}
          aria-hidden={!flipped}
        >
          <h1 className="text-2xl">{back}</h1>
        </div>
      </div>

      <Button
        className="fixed right-4"
        variant="outline"
        size="icon"
        onClick={() => handleStepping(DIRECTION.NEXT)}
      >
        {flipped ? <Check /> : <ChevronRight />}
      </Button>
    </div>
  );
}
