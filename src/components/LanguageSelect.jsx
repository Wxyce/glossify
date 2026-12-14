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

//base ui resolves the trigger label from { value, label } objects
const LANGUAGE_ITEMS = LANGUAGES.map(({ code, name }) => ({
  value: code,
  label: name,
}));

export function LanguageSelect({
  selectedLanguage,
  onChange,
  invalid = false,
  required = false,
}) {
  const [languages, setLanguages] = useState([]);

  useEffect(() => {
    setLanguages(LANGUAGES);
  }, []);

  //the select emits only the code, callers expect the full language object
  const handleValueChange = (code) => {
    onChange?.(LANGUAGES.find((lang) => lang.code === code) ?? null);
  };

  const selectedCode =
    typeof selectedLanguage === "string"
      ? selectedLanguage
      : selectedLanguage?.code;

  return (
    <Select
      items={LANGUAGE_ITEMS}
      value={selectedCode}
      onValueChange={handleValueChange}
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
