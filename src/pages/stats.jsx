import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { TimeTabBar } from "./components/stats/timetabbar";

import { LANGUAGES } from "../constants/languages";
import { LanguageSelect } from "../components/LanguageSelect";

export function Stats() {
  const navigate = useNavigate();

  const [timePeriod, setTimePeriod] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState(LANGUAGES[0]);
  const [selectedStats, setSelectedStats] = useState([]);

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle("Stats");
    }
  }, []);

  //handle timeperiod selection
  const handleTimePeriod = (value) => {
    setTimePeriod(value);
    //refreshStatsDisplay(timePeriod, selectedLanguage);
  };

  //language select
  const handleSelectedLanguage = (value) => {
    setSelectedLanguage(value);
    //refreshStatsDisplay(timePeriod, selectedLanguage);
  };

  //updating stats display
  useEffect(() => {
    refreshStatsDisplay(timePeriod, selectedLanguage);
  }, [timePeriod, selectedLanguage]);

  const refreshStatsDisplay = async (timeperiod, lang) => {
    const stats = await window.api.getStudyStatsByLanguage({
      period: timeperiod,
      language: lang.code,
    });
    setSelectedStats(stats);
    console.log(stats);
  };

  return (
    <>
      <TimeTabBar onSelect={handleTimePeriod} />
      <LanguageSelect
        selectedLanguage={selectedLanguage}
        onChange={handleSelectedLanguage}
      />
      <button onClick={() => navigate("/")}>Decks</button>
    </>
  );
}
