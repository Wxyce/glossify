import { Slider } from "@/components/ui/slider";
import { useState } from "react";

export function FontSize() {
  const [value, setValue] = useState(0);

  return (
    <div className="flex flex-row items-center justify-between">
      <h2>Font Size</h2>
      <Slider
        className=" w-full max-w-xs"
        value={value}
        onValueChange={(value) => setValue(Number(value))}
        min={0}
        max={24}
        step={1}
      ></Slider>
    </div>
  );
}
