import confetti from "canvas-confetti";

export function ConfettiSideCannons() {
  const end = Date.now() + 0.15 * 1000;

  let frameId = null;
  let cancelled = false;

  const frame = () => {
    frameId = null;

    if (cancelled || Date.now() > end) return;

    confetti({
      particleCount: 8,
      angle: 60,
      spread: 100,
      startVelocity: 60,
      decay: 0.9,
      gravity: 1.8,
      origin: { x: 0, y: 1 },
    });
    confetti({
      particleCount: 8,
      angle: 120,
      spread: 100,
      startVelocity: 60,
      decay: 0.9,
      gravity: 1.8,
      origin: { x: 1, y: 1 },
    });

    frameId = requestAnimationFrame(frame);
  };

  frame();

  return () => {
    cancelled = true;

    if (frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
    confetti.reset();
  };
}
