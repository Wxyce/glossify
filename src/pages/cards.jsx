import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { CardsGenerator } from "./components/cards/cardsGenerator";

export function Cards() {
  const navigate = useNavigate();
  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle("Cards");
    }
  }, []);

  return (
    <>
      <button
        onClick={() => {
          navigate("/");
        }}
      >
        deck
      </button>
      <CardsGenerator   selectedLanguage,
  homeLanguage,
  deckid,
  onGenerate,></CardsGenerator>
    </>
  );
}
