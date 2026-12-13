import { Badge } from "@/components/ui/badge";
import { useState } from "react";

export function SceneText({ dialogueLine }) {
  const [isHovered, setHovered] = useState(false);

  return (
    <div
      className="flex p-2 gap-2 hover:cursor-pointer"
      onClick={() => {
        setHovered(!isHovered);
      }}
    >
      <Badge>{dialogueLine.speaker}</Badge>
      {isHovered ? dialogueLine.translation : dialogueLine.text}
    </div>
  );
}
