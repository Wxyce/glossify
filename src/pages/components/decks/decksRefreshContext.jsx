import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

const DecksRefreshContext = createContext(null);

export function DecksRefreshProvider({ children }) {
  //every time this changes the deck grid refetches its decks
  const [revision, setRevision] = useState(0);

  const refreshDecks = useCallback(() => {
    setRevision((current) => current + 1);
  }, []);

  const value = useMemo(
    () => ({ revision, refreshDecks }),
    [revision, refreshDecks],
  );

  return (
    <DecksRefreshContext.Provider value={value}>
      {children}
    </DecksRefreshContext.Provider>
  );
}

export function useDecksRefresh() {
  const context = useContext(DecksRefreshContext);

  if (!context) {
    throw new Error("useDecksRefresh must be used inside a DecksRefreshProvider");
  }

  return context;
}
