let activeUtterance = null;

const LOCALE_BY_CODE = {
  en: "en-US",
  es: "es-ES",
  fr: "fr-FR",
  ja: "ja-JP",
  ko: "ko-KR",
  zh: "zh-CN",
};

function getLocale(language) {
  if (!language) {
    return "en-US";
  }

  if (typeof language === "string") {
    const code = language.toLowerCase();
    return LOCALE_BY_CODE[code] || language;
  }

  if (typeof language === "object") {
    const code = String(language.code || "").toLowerCase();
    return LOCALE_BY_CODE[code] || language.lang || "en-US";
  }

  return "en-US";
}

function speak(text, language) {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    console.log("speech synthesis unavailable");
    return;
  }

  const spokenText = String(text ?? "").trim();
  const locale = getLocale(language);
  const voices = window.speechSynthesis.getVoices();

  console.log("raw text:", text);
  console.log("spoken text:", spokenText);
  console.log("language:", language);
  console.log("locale:", locale);
  console.log(voices);

  if (!spokenText) {
    console.log("speech skipped: empty text");
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(spokenText);
  const matchingVoice =
    voices.find((voice) => voice.lang === locale) ||
    voices.find((voice) => voice.lang.startsWith(locale.slice(0, 2))) ||
    null;

  if (matchingVoice) {
    utterance.voice = matchingVoice;
    utterance.lang = matchingVoice.lang;
    console.log(
      "selected voice:",
      `${matchingVoice.name} (${matchingVoice.lang})`,
    );
  } else {
    utterance.lang = locale;
    console.log("selected voice: none");
  }

  utterance.onstart = () => console.log("speech started");
  utterance.onend = () => {
    console.log("speech ended");
    activeUtterance = null;
  };
  utterance.onerror = (event) => {
    console.log("speech error:", event);
    activeUtterance = null;
  };

  activeUtterance = utterance;
  console.log("utterance text:", activeUtterance.text);
  console.log("utterance lang:", activeUtterance.lang);
  window.speechSynthesis.speak(activeUtterance);
  console.log("speak called");
}

export function ReadButton({ front, language }) {
  const handleSpeak = (event) => {
    event.stopPropagation();

    const buttonText = String(event.currentTarget.textContent ?? "").trim();
    const textToSpeak = buttonText || String(front ?? "").trim();

    console.log("front prop:", front);
    console.log("button text:", buttonText);
    console.log("text to speak:", textToSpeak);

    speak(textToSpeak, language);
  };

  return <button onClick={handleSpeak}>{String(front ?? "Read")}</button>;
}
