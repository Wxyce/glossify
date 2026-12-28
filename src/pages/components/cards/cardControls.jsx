import { Recording } from "./Recording";
import { SentenceGenerator } from "./sentenceGenerator";
import { ExtraCardControls } from "./extraControls";

export function CardControls({
  selectedLanguageCode,
  selectedLanguage,
  word,
  onPronunciation,
  onSentenceGenerated,
  onMicrophoneStream,
}) {
  return (
    <div className="fixed bottom-4 w-full flex flex-row gap-2 justify-center items-center">
      <Recording
        selectedLanguage={selectedLanguageCode}
        word={word}
        onFinished={onPronunciation}
        onMicrophoneStream={onMicrophoneStream}
      />
      <SentenceGenerator
        selectedLang={selectedLanguage}
        word={word}
        onGenerated={onSentenceGenerated}
      />
      <ExtraCardControls word={word} language={selectedLanguageCode} />
    </div>
  );
}
