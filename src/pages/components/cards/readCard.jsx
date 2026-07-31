import { useState } from "react";

function normalizeAudioBytes(audioData) {
  if (!audioData) {
    throw new Error("No audio data returned from TTS");
  }

  if (typeof audioData === "string") {
    return audioData;
  }

  if (audioData instanceof Uint8Array) {
    return audioData;
  }

  if (audioData instanceof ArrayBuffer) {
    return new Uint8Array(audioData);
  }

  if (ArrayBuffer.isView(audioData)) {
    return new Uint8Array(
      audioData.buffer.slice(
        audioData.byteOffset,
        audioData.byteOffset + audioData.byteLength,
      ),
    );
  }

  if (audioData?.type === "Buffer" && Array.isArray(audioData.data)) {
    return Uint8Array.from(audioData.data);
  }

  if (Array.isArray(audioData)) {
    return Uint8Array.from(audioData);
  }

  throw new Error(
    `Unsupported audio payload type: ${Object.prototype.toString.call(audioData)}`,
  );
}

export function ReadButton({ text, language }) {
  const [loading, setLoading] = useState(false);

  const textToSpeech = async (text, language) => {
    setLoading(true);
    try {
      const response = await window.api.generateTTS({
        text,
        langCode: language,
      });

      if (!response.success) {
        console.error("speech failed", response.error);
      } else {
        try {
          const audioPayload = normalizeAudioBytes(response.data);

          if (
            typeof audioPayload === "string" ||
            audioPayload.byteLength === 0
          ) {
            throw new Error("received empty audio payload");
          }

          const blob = new Blob([audioPayload], { type: response.mimeType });
          const audioURL = URL.createObjectURL(blob);
          const audio = new Audio(audioURL);

          audio.onended = () => URL.revokeObjectURL(audioURL);
          audio.onerror = () => URL.revokeObjectURL(audioURL);

          await audio.play();
        } catch (error) {
          console.error("error loading audio", error);
        }
      }

      setLoading(false);
      return;
    } catch (error) {
      setLoading(false);
      console.error(error);
      return;
    }
  };

  //all the stuff above is useless but i will remove it later on just in case i wanna fall back to it.

  const handleSpeak = async (event) => {
    event.stopPropagation();

    await textToSpeech(text, language);

    //window.api.openweb(`https://forvo.com/search/${text}/`);
  };

  return (
    <button onClick={handleSpeak} disabled={loading}>
      {String(text ?? "Read")}
    </button>
  );
}
