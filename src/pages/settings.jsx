import React from "react";
import { useNavigate } from "react-router-dom";

import ModelSelect from "./components/settings/modelSelector";

export function Settings() {
  const navigate = useNavigate();

  return (
    <>
      <h1>settings</h1>
      <button onClick={() => navigate("/")}>Decks</button>
      <ModelSelect />
    </>
  );
}
