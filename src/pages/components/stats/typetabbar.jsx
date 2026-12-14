import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function TypeTabBar({ onChange }) {
  return (
    <Tabs
      defaultValue={"accuracy"}
      onValueChange={(value) => {
        onChange?.(value);
      }}
    >
      <TabsList>
        <TabsTrigger key={"accuracy"} value={"accuracy"}>
          Accuracy
        </TabsTrigger>
        <TabsTrigger key={"total"} value={"total"}>
          Questions
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
