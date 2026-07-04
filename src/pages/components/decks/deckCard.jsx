export default function DeckCard({ deck }) {
  return (
    <>
      <div>
        <h1>{deck?.name}</h1>
        <h1>{deck?.language}</h1>
        <h1>{deck?.id}</h1>
      </div>
    </>
  );
}
