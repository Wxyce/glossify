export function DeckDelete({ onDelete }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onDelete();
      }}
    >
      delete deck
    </button>
  );
}
