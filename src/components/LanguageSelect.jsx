import { LANGUAGES } from "../constants/languages";

export function LanguageSelect({ selectedLanguage, onChange }) {
  return (
    <select
      value={selectedLanguage?.code ?? ""}
      onChange={(event) =>
        onChange(
          LANGUAGES.find((lang) => lang.code === event.target.value) ??
            LANGUAGES[0],
        )
      }
    >
      {LANGUAGES.map((option) => (
        <option key={option.code} value={option.code}>
          {option.name}
        </option>
      ))}
    </select>
  );
}
