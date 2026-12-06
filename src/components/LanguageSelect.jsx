import { useEffect, useState } from "react";
import { LANGUAGES } from "../constants/languages";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

export function LanguageSelect({
  onChange,
  invalid = false,
  required = false,
}) {
  const [languages, setLanguages] = useState([]);

  useEffect(() => {
    setLanguages(LANGUAGES);
  }, []);

  return (
    <Select
      items={languages}
      onValueChange={onChange}
      required={required}
    >
      <SelectTrigger aria-invalid={invalid ? true : undefined}>
        <SelectValue placeholder="Select a language" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {languages.map((lang) => (
            <SelectItem key={lang.code} value={lang.code}>
              {lang.name}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
