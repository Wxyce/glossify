import { useNavigate } from "react-router-dom";

export default function DeckCard({ deck }) {
  const navigate = useNavigate();
  return (
    <>
      <div>
        <h1>{deck?.name}</h1>
        <h1>{deck?.language}</h1>
        <h1>{deck?.id}</h1>
        <button onClick={() => navigate(`/practice/${deck?.id}`)}>
          go to deck
        </button>
      </div>
    </>
  );
}
