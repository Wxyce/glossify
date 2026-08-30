import { Recording } from "./Recording";
import { SentenceGenerator } from "./sentenceGenerator";

export function CardControls({
  selectedLanguageCode,
  selectedLanguage,
  word,
  onPronunce,
  onSentenceGenerated,
}) {
  return (
    <div>
      <Recording
        selectedLanguage={selectedLanguageCode}
        word={word}
        onFinished={onPronunce}
      />
      <SentenceGenerator
        selectedLang={selectedLanguage}
        word={word}
        onGenerated={onSentenceGenerated}
      />
    </div>
  );
}
