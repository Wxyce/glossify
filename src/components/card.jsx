import React from "react";
import { useState, useRef } from "react";

const SWIPE_PADDING = 5;

const DIRECTION = Object.freeze({
  NEXT: "next",
  PREV: "prev",
});

export function Card({ front, back, cardStep }) {
  const stepRef = useRef(null);

  const [flipped, setFlipped] = useState(false);

  const isDown = useRef(false);

  const origMouseX = useRef(0);
  const [MousePosX, setMousePosX] = useState(window.innerWidth / 2);
  const [MousePosY, setMousePosY] = useState(window.innerHeight / 2);

  const targetRotate = useRef(0);
  const [currentRotate, setCurrentRotate] = useState(0);

  const [opacity, setOpacity] = useState(1);

  const animationReq = useRef(null);

  function onMove(event) {
    if (!isDown.current) return;

    setMousePosX(event.clientX);
    setMousePosY(event.clientY);

    if (isOutsideBounds(event)) {
      setMousePosX(window.innerWidth / 2);

      //setting whether card goes to previous or forward
      event.clientX > window.innerWidth / 2
        ? (stepRef.current = DIRECTION.NEXT)
        : (stepRef.current = DIRECTION.PREV);

      mouseUpGlobal();

      return;
    }

    const distanceToLeft = event.clientX - window.innerWidth / SWIPE_PADDING;
    const distanceToRight =
      window.innerWidth - event.clientX - window.innerWidth / SWIPE_PADDING;

    const minDistance = Math.min(distanceToLeft, distanceToRight);
    const maxDistance = window.innerWidth / 2;

    setOpacity(minDistance / maxDistance);

    //rotation logic
    const DeltaX = event.clientX - origMouseX.current;
    targetRotate.current = DeltaX * 0.9;
    origMouseX.current = event.clientX;
  }

  function mouseUpGlobal() {
    isDown.current = false;
    targetRotate.current = 0;
    setOpacity(1);
    setMousePosX(window.innerWidth / 2);
    setMousePosY(window.innerHeight / 2);
    setCurrentRotate(0);
    window.removeEventListener("mouseup", mouseUpGlobal);
    window.removeEventListener("mousemove", onMove);
    window.cancelAnimationFrame(animationReq.current);
    if (stepRef.current) {
      cardStep(stepRef.current);
    }
    stepRef.current = null;
    animationReq.current = null;
  }

  function startRotAnimation() {
    //don't start animation if it already exists
    if (animationReq.current) return;
    animationReq.current = requestAnimationFrame(animateCardRotate);
  }

  function animateCardRotate() {
    setCurrentRotate((prev) => prev + (targetRotate.current - prev) * 0.5);
    animationReq.current = requestAnimationFrame(animateCardRotate);
  }

  function isOutsideBounds(event) {
    const x = event.clientX;
    const y = event.clientY;

    return (
      x <= 0 + window.innerWidth / SWIPE_PADDING ||
      y <= 0 ||
      x >= window.innerWidth - window.innerWidth / SWIPE_PADDING ||
      y >= window.innerHeight
    );
  }

  function flipCard() {
    isDown.current = false;
    setFlipped((prev) => !prev);
  }

  window.addEventListener("resize", mouseUpGlobal);

  const frontText = typeof front === "string" ? front : (front?.text ?? "");
  const backText = typeof back === "string" ? back : (back?.text ?? "");

  return (
    <div
      id="card-back"
      style={{ left: `${MousePosX}px`, top: `${MousePosY}px` }}
      onMouseDown={(e) => {
        isDown.current = true;
        origMouseX.current = e.clientX;
        startRotAnimation();
        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", mouseUpGlobal);
      }}
    >
      <div
        id="card"
        className={flipped ? "flipped" : "unflipped"}
        onClick={flipCard}
        style={{
          opacity: `${opacity}`,
          transform: `translate(-50%, -50%) rotate(${currentRotate}deg)`,
        }}
      >
        {flipped ? frontText : backText}
      </div>
    </div>
  );
}
