import { Recording } from "./Recording";
import { SentenceGenerator } from "./sentenceGenerator";

export function CardControls({
  selectedLanguageCode,
  selectedLanguage,
  word,
  onFinished,
}) {
  return (
    <div>
      <Recording
        selectedLanguage={selectedLanguageCode}
        word={word}
        onFinished={(e) => console.log(e)}
      />
      <SentenceGenerator selectedLang={selectedLanguage} word={word} />
    </div>
  );
}
