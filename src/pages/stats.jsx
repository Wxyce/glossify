import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { TimeTabBar } from "./components/stats/timetabbar";

import { LANGUAGES } from "../constants/languages";
import { LanguageSelect } from "../components/LanguageSelect";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function Stats() {
  const navigate = useNavigate();

  const [timePeriod, setTimePeriod] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState(LANGUAGES[0]);
  const [selectedStats, setSelectedStats] = useState([]);
  const [displayStats, setDisplayStats] = useState([]);

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitleType("stats");
    }
  }, []);

  //handle timeperiod selection
  const handleTimePeriod = (value) => {
    setTimePeriod(value);
  };

  //language select
  const handleSelectedLanguage = (value) => {
    setSelectedLanguage(value);
  };

  //turning stats ended_at to date
  const toDate = (integerDate) => {
    const jsDate = new Date(integerDate * 1000);
    return jsDate;
  };

  //x axis
  //turning the current stats to something that is able to be displayed by recharts, ie changing the date to a correct format
  const createTodayData = (data) => {
    let finalDisplay = [];
    //go through all the data to reformat the date to something for the day (time)
    for (const d of data) {
      const date = toDate(d["ended_at"]);
      const formatted_date = new Date(date).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
      console.log(formatted_date);

      //next is formatting the accuracy and also the total
      const total = d["total"];
      const correct = d["correct"];

      //finally append it to the display
      finalDisplay.push({
        date: formatted_date,
        total: total,
        correct: correct,
      });
    }
    setDisplayStats(finalDisplay);
    console.log(finalDisplay);
  };

  const createWeekData = (data) => {
    let finalDisplay = [];
    let dateData = new Map();
    //go through all of the data to reformat the date to something for the week (by day)
    for (const d of data) {
      const date = toDate(d["ended_at"]);
      const formatted_date = new Date(date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      console.log(formatted_date);

      //next is formatting the accuracy and also the total
      const total = d["total"];
      const correct = d["correct"];

      //formatting the accuracy and also total, however if that date already exists add it on
      if (dateData.has(formatted_date)) {
        const date_data = dateData.get(formatted_date);
        const new_data = {
          date: formatted_date,
          total: date_data["total"] + total,
          correct: date_data["correct"] + correct,
        };
        dateData.set(formatted_date, new_data);
      } else {
        const date_data = {
          date: formatted_date,
          total: total,
          correct: correct,
        };
        console.log("set a new date", date_data);
        dateData.set(formatted_date, date_data);
      }
    }
    //turn map to array setting it as final_display
    finalDisplay = Array.from(dateData.values());
    console.log(dateData);
    console.log("final display from week data: ", finalDisplay);
    setDisplayStats(finalDisplay);
  };

  const createMonthData = (data) => {
    let finalDisplay = [];
    let dateData = new Map();

    //go through all of the data to reformat the date to something for the month (by day)
    for (const d of data) {
      const date = toDate(d["ended_at"]);
      const formatted_date = new Date(date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      console.log(formatted_date);

      //next is formatting the accuracy and also the total
      const total = d["total"];
      const correct = d["correct"];

      //formatting the accuracy and also total, however if that date already exists add it on
      if (dateData.has(formatted_date)) {
        const date_data = dateData.get(formatted_date);
        const new_data = {
          date: formatted_date,
          total: date_data["total"] + total,
          correct: date_data["correct"] + correct,
        };
        dateData.set(formatted_date, new_data);
      } else {
        const date_data = {
          date: formatted_date,
          total: total,
          correct: correct,
        };
        dateData.set(formatted_date, date_data);
      }
    }
    //turn map to array setting it as final_display
    finalDisplay = Array.from(dateData.values());
    console.log(dateData);
    console.log("final display from month data: ", finalDisplay);
    setDisplayStats(finalDisplay);
  };

  const createYearData = (data) => {
    let finalDisplay = [];
    let dateData = new Map();

    //go through all of the data to reformat the date to something for the year (by month)
    for (const d of data) {
      const date = toDate(d["ended_at"]);
      const formatted_date = new Date(date).toLocaleDateString("en-US", {
        month: "short",
      });
      console.log(formatted_date);

      //next is formatting the accuracy and also the total
      const total = d["total"];
      const correct = d["correct"];

      //formatting the accuracy and also total, however if that date already exists add it on
      if (dateData.has(formatted_date)) {
        const date_data = dateData.get(formatted_date);
        const new_data = {
          date: formatted_date,
          total: date_data["total"] + total,
          correct: date_data["correct"] + correct,
        };
        dateData.set(formatted_date, new_data);
      } else {
        const date_data = {
          date: formatted_date,
          total: total,
          correct: correct,
        };
        dateData.set(formatted_date, date_data);
      }
    }
    //turn map to array setting it as final_display
    finalDisplay = Array.from(dateData.values());
    console.log(dateData);
    console.log("final display from year data: ", finalDisplay);
    setDisplayStats(finalDisplay);
  };

  const createAllTimeData = (data) => {
    //get the max and then the range of the dates then calculating whether to use day, month, year etc
    let dates = [];
    const ONE_DAY_MS = 24 * 60 * 60 * 1000;
    for (const d of data) {
      const date = d["ended_at"];
      // * 1000 because sql stores it as seconds not miliseconds
      dates.push(date * 1000);
    }

    //get the max and min for the range
    const max_date = Math.max(...dates);
    const min_date = Math.min(...dates);
    //turning the difference to days
    const difference = Math.abs(min_date - max_date) / ONE_DAY_MS;

    console.log(`difference:${difference}, max${max_date} min${min_date}`);

    if (difference <= 7) {
      createTodayData(data);
    } else if (difference <= 30) {
      createMonthData(data);
    } else if (difference >= 365) {
      createYearData(data);
    } else {
      createMonthData(data);
    }
  };

  const refreshStatsDisplay = async (timeperiod, lang) => {
    const stats = await window.api.getStudyStatsByLanguage({
      period: timeperiod,
      language: lang.code,
    });

    setSelectedStats(stats);
    console.log(stats);

    //using switches to correct set display
    switch (timeperiod) {
      //today
      case 86400:
        createTodayData(stats);
        break;
      //week
      case 604800:
        createWeekData(stats);
        break;
      //month
      case 2592000:
        createMonthData(stats);
        break;
      //year
      case 31536000:
        createYearData(stats);
        break;
      //all time
      case 0:
        createAllTimeData(stats);
        break;
    }
  };

  //updating stats display
  useEffect(() => {
    refreshStatsDisplay(timePeriod, selectedLanguage);
  }, [timePeriod, selectedLanguage]);

  //geenrate fake stats
  const fakeStats = async () => {
    await window.api.generateFakeData();
  };

  return (
    <>
      <TimeTabBar onSelect={handleTimePeriod} />
      <LanguageSelect
        selectedLanguage={selectedLanguage}
        onChange={handleSelectedLanguage}
      />
      <AreaChart
        style={{
          width: "100%",
          maxWidth: "700px",
          maxHeight: "70vh",
          aspectRatio: 1.618,
        }}
        responsive
        data={displayStats}
      >
        <CartesianGrid vertical={false}></CartesianGrid>
        <XAxis
          dataKey={"date"}
          tickLine={false}
          axisLine={false}
          tickMargin={0}
          minTickGap={32}
        />
        <Tooltip />
        <Area dataKey="correct" type="natural" fill="#4287f58a" />
        <Area dataKey="total" type="natural" fill="#8c159070" />
      </AreaChart>
      <button onClick={() => navigate("/")}>Decks</button>
      <button onClick={fakeStats}>Generate fake data</button>
    </>
  );
}
