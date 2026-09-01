import { useState } from "react";

export function SceneText({ dialogueLine }) {
  const [isHovered, setHovered] = useState(false);

  return (
    <p
      onMouseEnter={() => {
        setHovered(true);
      }}
      onMouseLeave={() => {
        setHovered(false);
      }}
    >
      <strong>{dialogueLine.speaker}:</strong>{" "}
      {isHovered ? dialogueLine.translation : dialogueLine.text}
    </p>
  );
}
