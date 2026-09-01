export function TimeTabBar({ onSelect }) {
  //select is just returning time frame

  return (
    <div>
      <button
        onClick={() => {
          onSelect(86400);
        }}
      >
        Today
      </button>
      <button
        onClick={() => {
          onSelect(604800);
        }}
      >
        Week
      </button>
      <button
        onClick={() => {
          onSelect(2592000);
        }}
      >
        Month
      </button>
      <button
        onClick={() => {
          onSelect(31536000);
        }}
      >
        Year
      </button>
      <button
        onClick={() => {
          onSelect(0);
        }}
      >
        All Time
      </button>
    </div>
  );
}
