const WHISPER_HF_LANGUAGES = [
  "afrikaans", "albanian", "amharic", "arabic", "armenian", "assamese",
  "asturian", "azerbaijani", "bashkir", "basque", "belarusian", "bengali",
  "bosnian", "breton", "bulgarian", "burmese", "catalan", "cebuano",
  "chinese", "croatian", "czech", "danish", "dutch", "english",
  "esperanto", "estonian", "faroese", "finnish", "french", "galician",
  "georgian", "german", "greek", "gujarati", "haitian creole", "hausa",
  "hawaiian", "hebrew", "hindi", "hungarian", "icelandic", "indonesian",
  "interlingua", "irish", "italian", "japanese", "javanese", "kannada",
  "kazakh", "khmer", "korean", "lao", "latin", "latvian",
  "lingala", "lithuanian", "luxembourgish", "macedonian", "malagasy", "malay",
  "malayalam", "maltese", "maori", "marathi", "mongolian", "nepali",
  "norwegian", "occitan", "odia", "pashto", "persian", "polish",
  "portuguese", "punjabi", "romanian", "russian", "sanskrit", "scottish gaelic",
  "serbian", "shona", "sindhi", "sinhala", "slovak", "slovenian",
  "somali", "spanish", "sundanese", "swahili", "swedish", "tagalog",
  "tajik", "tamil", "tatar", "telugu", "thai", "tibetan",
  "turkish", "turkmen", "ukrainian", "urdu", "uzbek", "vietnamese",
  "welsh", "yiddish", "yoruba"
];

export function LanguageSelect({ selectedLanguage, onChange }) {
  return (
    <select value={selectedLanguage} onChange={(event) => onChange(event.target.value)}>
      {WHISPER_HF_LANGUAGES.map((option) => (
        <option key={option} value={option}>
          {option.toUpperCase()}
        </option>
      ))}
    </select>
  );
}
