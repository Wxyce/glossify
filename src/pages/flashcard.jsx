import React from "react";
import { useNavigate, useParams } from "react-router-dom";

export function Flashcards() {
  const navigate = useNavigate();
  const { deckid } = useParams();

  return (
    <>
      <h1>flashcards {deckid}</h1>
      <button onClick={() => navigate("/")}>Decks</button>
    </>
  );
}
