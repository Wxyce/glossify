import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

//seconds for each range, matching the values the stats api expects
const TIME_RANGES = [
  { value: 86400, label: "Today" },
  { value: 604800, label: "Week" },
  { value: 2592000, label: "Month" },
  { value: 31536000, label: "Year" },
  { value: 0, label: "All Time" },
];

export function TimeTabBar({ onSelect }) {
  return (
    <Tabs
      defaultValue={0}
      onValueChange={(value) => {
        onSelect?.(value);
      }}
    >
      <TabsList>
        {TIME_RANGES.map(({ value, label }) => (
          <TabsTrigger key={value} value={value}>
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
