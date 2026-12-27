import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectGroup,
  SelectValue,
} from "@/components/ui/select";
import { useEffect, useState } from "react";
import { applyTheme } from "@/lib/theme";

const items = [
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" },
  { label: "System", value: "system" },
];

export function Theme() {
  const [theme, setTheme] = useState("");

  const handleSelectChange = async (value) => {
    try {
      await window.api.saveTheme(value);
      await window.api.setTheme(value);

      setTheme(value);
      applyTheme(value);
    } catch (error) {
      console.error("failed to save theme", error);
      return error;
    }
  };

  const getTheme = async () => {
    const theme = await window.api.getTheme();
    setTheme(theme);
    applyTheme(theme);
  };

  useEffect(() => {
    getTheme();
  }, []);

  return (
    <div className="flex flex-row justify-between items-center  ">
      <h2>Theme</h2>
      <Select items={items} value={theme} onValueChange={handleSelectChange}>
        <SelectTrigger>
          <SelectValue placeholder="Theme" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}
