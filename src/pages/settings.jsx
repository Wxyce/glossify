import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import ModelSelect from "./components/settings/modelSelector";

export function Settings() {
  const navigate = useNavigate();

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle("Settings");
    }
  }, []);

  return (
    <>
      <h1>settings</h1>
      <button onClick={() => navigate("/")}>Decks</button>
      <ModelSelect />
    </>
  );
}
