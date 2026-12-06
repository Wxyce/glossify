import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

//how long the button has to be held before it deletes, in ms
const HOLD_DURATION = 2000;

export function HoldDelete({ onDelete }) {
  const [holding, setHolding] = useState(false);
  const timeoutRef = useRef(null);

  const clearHold = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setHolding(false);
  };

  const startHolding = (event) => {
    //only react to the primary button / touch / pen
    if (event.button !== 0) return;
    //keep the drawer from treating this as a swipe
    event.stopPropagation();
    if (timeoutRef.current) return;

    setHolding(true);
    timeoutRef.current = setTimeout(() => {
      timeoutRef.current = null;
      setHolding(false);
      onDelete();
    }, HOLD_DURATION);
  };

  const cancelHolding = () => {
    clearHold();
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return (
    <Button
      variant="destructive"
      onPointerDown={startHolding}
      onPointerUp={cancelHolding}
      onPointerLeave={cancelHolding}
      onPointerCancel={cancelHolding}
      onContextMenu={(event) => event.preventDefault()}
      className="relative touch-none overflow-hidden select-none"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-0 bg-destructive/30"
        style={{
          width: holding ? "100%" : "0%",
          transition: holding
            ? `width ${HOLD_DURATION}ms linear`
            : "width 250ms ease-out",
        }}
      />
      <span className="relative z-10 inline-flex items-center gap-2">
        Delete
      </span>
    </Button>
  );
}
