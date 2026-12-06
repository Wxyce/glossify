import { useRef, useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { ReadButton } from "./readCard";
import { Sentence } from "./sentence";

const DIRECTION = Object.freeze({
  NEXT: "next",
  PREV: "prev",
});

export function Card({ front, back, cardStep, correct, language, sentence }) {
  const [flipped, setFlipped] = useState(false);
  const gradingRef = useRef(false);

  //just placeholder hotkeys for flipping etc right now
  // z, x for previous and next respectively
  // space for flipping

  useHotkeys("z", () => handleStepping(DIRECTION.PREV));
  useHotkeys("x", () => handleStepping(DIRECTION.NEXT));
  useHotkeys("space", (event) => {
    handleClick(event);
  });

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
        setFlipped(false);
        //wait for the answer to be saved before moving on
        await correct(true);
        cardStep(DIRECTION.NEXT);
        return;
      }
      if (direction === DIRECTION.PREV) {
        setFlipped(false);
        await correct(false);
        cardStep(DIRECTION.PREV);
        return;
      }
    } finally {
      gradingRef.current = false;
    }
  }

  return (
    <div>
      <h1
        style={{
          opacity: flipped ? 0 : 1,
        }}
      >
        <ReadButton text={front} language={language} />
        {sentence && (
          <Sentence base={sentence.base} translated={sentence.translated} />
        )}
      </h1>
      <h1
        style={{
          opacity: flipped ? 1 : 0,
        }}
      >
        {back}
      </h1>
    </div>
  );
}
