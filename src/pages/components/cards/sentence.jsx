import { hover } from "motion";
import { useState } from "react";

export function Sentence({ base, translated }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div>
      <p
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {base}
      </p>
      {hovered && <p style={{ position: "absolute" }}>{translated}</p>}
    </div>
  );
}
