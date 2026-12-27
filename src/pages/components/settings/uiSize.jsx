import { Slider } from "@/components/ui/slider";
import { useState, useEffect } from "react";

export function InterfaceSize() {
  const [size, setSize] = useState(1);

  const handleSliderChange = async (value) => {
    if (size == value) {
      return;
    }

    try {
      await window.api.saveInterfaceSize(value);
      setSize(value);
    } catch (error) {
      return error;
    }
  };

  const getInterfaceSize = async () => {
    const interfaceSize = await window.api.getInterfaceSize();
    setSize(interfaceSize);
  };

  useEffect(() => {
    getInterfaceSize();
  }, []);

  return (
    <div className="flex flex-row items-center justify-between">
      <h2>Interface Scale: {size}</h2>
      <Slider
        className=" w-full max-w-xs"
        value={size}
        onValueChange={handleSliderChange}
        min={1}
        max={5}
        step={0.25}
      ></Slider>
    </div>
  );
}
