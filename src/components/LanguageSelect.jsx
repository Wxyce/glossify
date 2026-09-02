import { LANGUAGES } from "../constants/languages";

export function LanguageSelect({ selectedLanguage, onChange }) {
  return (
    <select
      value={selectedLanguage?.code ?? ""}
      onChange={(event) => {
        const changedLang = LANGUAGES.find(
          (lang) => lang.code === event.target.value,
        );
        onChange(changedLang ?? LANGUAGES[0]);
      }}
    >
      {LANGUAGES.map((option) => (
        <option key={option.code} value={option.code}>
          {option.name}
        </option>
      ))}
    </select>
  );
}
