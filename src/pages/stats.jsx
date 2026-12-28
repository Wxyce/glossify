import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { TimeTabBar } from "./components/stats/timetabbar";

import { LANGUAGES } from "../constants/languages";
import { LanguageSelect } from "../components/LanguageSelect";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { TypeTabBar } from "./components/stats/typetabbar";
import { toast } from "@/components/ui/toast";

const chartConfig = {
  accuracy: {
    label: "Accuracy",
  },
  total: {
    label: "Total Questions",
  },
};

export function Stats() {
  const navigate = useNavigate();

  const [timePeriod, setTimePeriod] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState(LANGUAGES[0]);
  const [activeChart, setActiveChart] = useState("accuracy");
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

  //accuracy is plotted as a percentage rounded to one decimal place
  const toAccuracyPercent = (correct, total) => {
    if (!total) return 0;
    return Math.round((correct / total) * 1000) / 10;
  };

  //merges sessions that land on the same x axis value, keeping accuracy weighted
  const addDataPoint = (points, date, total, correct) => {
    const existing = points.get(date);
    const nextTotal = (existing?.total ?? 0) + total;
    const nextCorrect = (existing?.correct ?? 0) + correct;

    points.set(date, {
      date,
      total: nextTotal,
      correct: nextCorrect,
      accuracy: toAccuracyPercent(nextCorrect, nextTotal),
    });
  };

  //x axis
  //turning the current stats to something that is able to be displayed by recharts, ie changing the date to a correct format
  const createTodayData = (data) => {
    const finalDisplay = data.map((d) => {
      const formattedDate = toDate(d["ended_at"]).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });

      return {
        date: formattedDate,
        total: d["total"],
        accuracy: toAccuracyPercent(d["correct"], d["total"]),
      };
    });

    setDisplayStats(finalDisplay);
  };

  const createWeekData = (data) => {
    const dateData = new Map();

    //go through all of the data to reformat the date to something for the week (by day)
    for (const d of data) {
      const formattedDate = toDate(d["ended_at"]).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });

      //if that date already exists the helper adds the session onto it
      addDataPoint(dateData, formattedDate, d["total"], d["correct"]);
    }

    setDisplayStats(Array.from(dateData.values()));
  };

  const createMonthData = (data) => {
    const dateData = new Map();

    //go through all of the data to reformat the date to something for the month (by day)
    for (const d of data) {
      const formattedDate = toDate(d["ended_at"]).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });

      //if that date already exists the helper adds the session onto it
      addDataPoint(dateData, formattedDate, d["total"], d["correct"]);
    }

    setDisplayStats(Array.from(dateData.values()));
  };

  const createYearData = (data) => {
    const dateData = new Map();

    //go through all of the data to reformat the date to something for the year (by month)
    for (const d of data) {
      const formattedDate = toDate(d["ended_at"]).toLocaleDateString("en-US", {
        month: "short",
      });

      //if that month already exists the helper adds the session onto it
      addDataPoint(dateData, formattedDate, d["total"], d["correct"]);
    }

    setDisplayStats(Array.from(dateData.values()));
  };

  const createAllTimeData = (data) => {
    if (!Array.isArray(data) || data.length === 0) {
      setDisplayStats([]);
      return;
    }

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

  const refreshStatsDisplay = async (
    timeperiod,
    lang,
    isStale = () => false,
  ) => {
    const languageCode = typeof lang === "string" ? lang : lang?.code;
    const stats = await window.api.getStudyStatsByLanguage({
      period: timeperiod,
      language: languageCode,
    });

    if (isStale()) return;

    setSelectedStats(stats);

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
    let cancelled = false;

    const loadStats = async () => {
      try {
        await refreshStatsDisplay(
          timePeriod,
          selectedLanguage,
          () => cancelled,
        );
      } catch (error) {
        if (cancelled) return;

        toast.add({
          title: "Error loading stats.",
          description: error?.message ?? String(error),
          type: "error",
        });
      }
    };

    loadStats();

    return () => {
      cancelled = true;
    };
  }, [timePeriod, selectedLanguage]);

  return (
    <div className="flex flex-col gap-2 p-4">
      <div className="flex flex-row gap-2">
        <TimeTabBar onSelect={handleTimePeriod} />
        <LanguageSelect
          selectedLanguage={selectedLanguage}
          onChange={handleSelectedLanguage}
        />
        <TypeTabBar onChange={setActiveChart} />
      </div>
      <ChartContainer
        config={chartConfig}
        className={"aspect-auto h-[420px] w-full"}
      >
        <LineChart responsive data={displayStats}>
          <CartesianGrid vertical={false}></CartesianGrid>
          <XAxis
            dataKey={"date"}
            tickLine={false}
            axisLine={false}
            tickMargin={0}
            minTickGap={32}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                indicator="dot"
                valueFormatter={(value, name) =>
                  name === "accuracy"
                    ? `${value}%`
                    : Number(value).toLocaleString()
                }
              />
            }
          />
          <Line
            dataKey={activeChart}
            name={activeChart}
            type="natural"
            fill="#4287f58a"
            dot={false}
            strokeWidth={2}
          />
        </LineChart>
      </ChartContainer>
    </div>
  );
}
