import { useNavigate } from "react-router-dom";

export default function DeckCard({ deck, onUpdate }) {
  const navigate = useNavigate();

  const handleDeckDelete = async () => {
    try {
      await window.api.deleteDeck(deck?.id);
      onUpdate();
    } catch (error) {
      console.log("error in deleting card in the decks sel: ", error);
      throw error;
    }
  };

  return (
    <>
      <div>
        <h1>{deck?.name}</h1>
        <h1>{deck?.language}</h1>
        <h1>{deck?.id}</h1>
        <button onClick={() => navigate(`/practice/${deck?.id}`)}>
          go to deck
        </button>
        <button onClick={handleDeckDelete}>delete deck</button>
      </div>
    </>
  );
}
