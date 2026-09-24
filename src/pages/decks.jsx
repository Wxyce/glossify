import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import DecksSelect from "./components/decks/decksSelector";

export function Decks() {
  const navigate = useNavigate();

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle("Decks");
    }
  }, []);

  return (
    <>
      <DecksSelect />
      <button onClick={() => navigate("/settings")}>Settings</button>
      <button onClick={() => navigate("/stats")}>Stats</button>
    </>
  );
}
