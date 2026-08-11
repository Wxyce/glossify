import { Recording } from "./Recording";
import { SentenceGenerator } from "./sentenceGenerator";

export function CardControls({
  selectedLanguageCode,
  selectedLanguage,
  word,
  onFinished,
  onSentenceGenerated,
}) {
  return (
    <div>
      <Recording
        selectedLanguage={selectedLanguageCode}
        word={word}
        onFinished={(e) => console.log(e)}
      />
      <SentenceGenerator
        selectedLang={selectedLanguage}
        word={word}
        onGenerated={onSentenceGenerated}
      />
    </div>
  );
}
