import React from "react";
import { useNavigate } from "react-router-dom";

import DecksSelect from "./components/decks/decksSelector";

export function Decks() {
  const navigate = useNavigate();

  return (
    <>
      <h1>decks</h1>
      <DecksSelect />
      <button onClick={() => navigate("/settings")}>Settings</button>
      <button onClick={() => navigate("/practice/5")}>test</button>
    </>
  );
}
