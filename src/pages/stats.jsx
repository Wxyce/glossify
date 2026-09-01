import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { TimeTabBar } from "./components/stats/timetabbar";

export function Stats() {
  const navigate = useNavigate();

  const [timePeriod, setTimePeriod] = useState(0);

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle("Stats");
    }
  }, []);

  return (
    <>
      <TimeTabBar onSelect={setTimePeriod} />
      <button onClick={() => navigate("/")}>Decks</button>
    </>
  );
}
