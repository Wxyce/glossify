import { createContext, useContext, useMemo, useState } from "react";

const DeckFilterContext = createContext(null);

export function DeckFilterProvider({ children }) {
  const [searchText, setSearchText] = useState("");
  const [languages, setLanguages] = useState([]);

  const value = useMemo(
    () => ({ searchText, setSearchText, languages, setLanguages }),
    [searchText, languages],
  );

  return (
    <DeckFilterContext.Provider value={value}>
      {children}
    </DeckFilterContext.Provider>
  );
}

export function useDeckFilter() {
  const context = useContext(DeckFilterContext);

  if (!context) {
    throw new Error("useDeckFilter must be used inside a DeckFilterProvider");
  }

  return context;
}
