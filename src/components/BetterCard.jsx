import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  animate,
} from "motion/react";
import { useState, useRef, useEffect } from "react";
import { ReadButton } from "./readCard.jsx";
import { Sentence } from "./sentence.jsx";

const SWIPE_PADDING = 5;

const DIRECTION = Object.freeze({
  NEXT: "next",
  PREV: "prev",
});

export function Card({ front, back, cardStep, correct, language, sentence }) {
  const [windowSize, setWindowSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  const [flipped, setFlipped] = useState(false);
  const dragging = useRef(false);

  //position of the card, 0,0 is centered
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  //rotation z is using a spring
  const rotateZ = useSpring(0, {
    stiffness: 250,
    damping: 20,
  });

  //rotation y is using a spring
  const rotateY = useSpring(0, {
    stiffness: 300,
    damping: 25,
  });

  //setting opacity based off the card positioning in base of the padding
  const opacity = useTransform(
    x,
    [-windowSize.width / SWIPE_PADDING, 0, windowSize.width / SWIPE_PADDING],
    [0.25, 1, 0.25],
  );

  //setting the rotation of the card based off velocity, controls the dragging rotation
  function handleDrag(_, info) {
    rotateZ.set(info.velocity.x * 0.025);
  }

  //when the drag is done we will test if it is beyond the padding then if it is return it to inside
  //if it isn't it will go to the oppsite side and come sliding in

  // if the card is flipped use direction + say its correct if swipped right
  // if the card is not flipped only use direction dont record the correct
  function handleDragEnd() {
    dragging.current = false;

    if (Math.abs(x.get()) < windowSize.width / SWIPE_PADDING) {
      animate(x, 0, {
        type: "spring",
        stiffness: 250,
        damping: 25,
      });
    } else if (Math.abs(x.get()) > windowSize.width / SWIPE_PADDING) {
      //testing if the card is going to the left or going to the right
      if (x.get() > 0) {
        //going to the right
        cardStep(DIRECTION.NEXT);

        //testing for flipped
        if (flipped) correct(true);
        setFlipped(false);
        rotateY.set(0);
        animate(x, 0, {
          from: -windowSize.width,
          type: "spring",
          stiffness: 250,
          damping: 50,
        });
      }
      if (x.get() < 0) {
        //going to the left
        cardStep(DIRECTION.PREV);

        //testing for flipped
        if (flipped) correct(false);
        setFlipped(false);
        rotateY.set(0);
        animate(x, 0, {
          from: windowSize.width,
          type: "spring",
          stiffness: 250,
          damping: 50,
        });
      }
    }
    //rotation z and y always goes back to 0 when the drag is done
    animate(rotateZ, 0, {
      type: "spring",
      stiffness: 250,
      damping: 20,
    });

    animate(y, 0, {
      type: "spring",
      stiffness: 250,
      damping: 25,
    });
  }

  //clicking flips the card
  function handleClick() {
    if (dragging.current) return;
    if (Math.abs(x.get()) > 1) return;

    const next = !flipped;
    setFlipped(next);

    animate(rotateY, next ? 180 : 0, {
      type: "spring",
      stiffness: 300,
      damping: 25,
    });
  }

  //setting window padding:
  useEffect(() => {
    const handleResize = () =>
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div
      style={{
        display: "grid",
        placeItems: "center",
        perspective: 500,
        height: "100vh",
      }}
    >
      <motion.div
        drag
        dragMomentum={false}
        dragElastic={0.1}
        onDragStart={() => (dragging.current = true)}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        //dragConstraints={{ left: -200, right: 200 }}
        onClick={handleClick}
        style={{
          x,
          y,
          rotateZ,
          rotateY,
          opacity,

          width: 250,
          height: 350,
          background: "#4a4a4a",

          position: "relative",

          transformStyle: "preserve-3d",
          cursor: "grab",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,

            display: "grid",
            placeItems: "center",

            opacity: flipped ? 0 : 1,
            backfaceVisibility: "hidden",
          }}
        >
          <ReadButton text={front} language={language} />
          {sentence && (
            <Sentence base={sentence.base} translated={sentence.translated} />
          )}
        </div>

        <div
          style={{
            position: "absolute",
            inset: 0,

            display: "grid",
            placeItems: "center",

            transform: "rotateY(180deg)",
            opacity: flipped ? 1 : 0,
            backfaceVisibility: "hidden",
          }}
        >
          {back}
        </div>
      </motion.div>
    </div>
  );
}
