import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import DecksSelect from "./components/decks/decksSelector";

export function Decks() {
  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle("Decks");
    }
  }, []);

  return (
    <>
      <DecksSelect />
    </>
  );
}
