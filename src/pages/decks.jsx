import { useEffect } from "react";

import DecksSelect from "./components/decks/decksSelector";

export function Decks() {
  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitleType("decks");
    }
  }, []);

  return (
    <>
      <DecksSelect />
    </>
  );
}
