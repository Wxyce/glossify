import { useEffect, useState } from "react";

import { create } from "motion/react-m";

export default function DeckCard({ key, deck }) {
  return (
    <>
      <div>
        <h1>{key}</h1>
        <h1>{deck}</h1>
      </div>
    </>
  );
}
