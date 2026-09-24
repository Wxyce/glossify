import confetti from "canvas-confetti";

export function ConfettiSideCannons() {
  const end = Date.now() + 0.15 * 1000;

  const frame = () => {
    if (Date.now() > end) return;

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

    requestAnimationFrame(frame);
  };

  frame();
}
