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

  const buildChartData = (data, getBucket) => {
    const buckets = new Map();

    for (const d of data) {
      if (d.ended_at == null) continue;

      const bucket = getBucket(toDate(d.ended_at));
      const existing = buckets.get(bucket.key);
      const total = (existing?.total ?? 0) + (d.total ?? 0);
      const correct = (existing?.correct ?? 0) + (d.correct ?? 0);

      buckets.set(bucket.key, {
        ...bucket,
        total,
        correct,
        accuracy: toAccuracyPercent(correct, total),
      });
    }

    return [...buckets.values()]
      .sort((a, b) => a.sortKey - b.sortKey)
      .map(({ key, sortKey, label, ...point }) => ({
        ...point,
        date: label,
      }));
  };

  const timeBucket = (date) => {
    const sortKey = Math.floor(date.getTime() / 60000) * 60000;

    return {
      key: String(sortKey),
      sortKey,
      label: date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
    };
  };

  const dayBucket = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return {
      key: `${year}-${month}-${day}`,
      sortKey: new Date(year, date.getMonth(), date.getDate()).getTime(),
      label: date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    };
  };

  const monthBucket = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");

    return {
      key: `${year}-${month}`,
      sortKey: new Date(year, date.getMonth(), 1).getTime(),
      label: date.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      }),
    };
  };

  //x axis
  //turning the current stats to something that is able to be displayed by recharts, ie changing the date to a correct format
  const createDayData = (data) => {
    setDisplayStats(buildChartData(data, dayBucket));
  };

  const createTodayData = (data) => {
    setDisplayStats(buildChartData(data, timeBucket));
  };

  const createWeekData = (data) => {
    setDisplayStats(buildChartData(data, dayBucket));
  };

  const createMonthData = (data) => {
    setDisplayStats(buildChartData(data, dayBucket));
  };

  const createYearData = (data) => {
    setDisplayStats(buildChartData(data, monthBucket));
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

    if (difference <= 30) {
      createDayData(data);
    } else {
      createYearData(data);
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
        className={
          "aspect-auto h-[420px] w-full rounded-2xl border border-border"
        }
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
            stroke="#4287f5"
            strokeWidth={2}
            dot={{
              r: 4,
              fill: "#4287f5",
              stroke: "#4287f5",
              strokeWidth: 1,
            }}
            activeDot={{
              r: 6,
              fill: "#4287f5",
              stroke: "#4287f5",
              strokeWidth: 2,
            }}
          />
        </LineChart>
      </ChartContainer>
    </div>
  );
}
