import { useState } from "react";

function toArrayBuffer(audioData) {
  if (!audioData) {
    throw new Error("No audio data returned from TTS");
  }

  if (audioData instanceof ArrayBuffer) {
    return audioData.slice(0);
  }

  if (ArrayBuffer.isView(audioData)) {
    return audioData.buffer.slice(
      audioData.byteOffset,
      audioData.byteOffset + audioData.byteLength,
    );
  }

  if (audioData?.type === "Buffer" && Array.isArray(audioData.data)) {
    return Uint8Array.from(audioData.data).buffer;
  }

  if (audioData?.buffer instanceof ArrayBuffer) {
    return audioData.buffer.slice(
      audioData.byteOffset || 0,
      (audioData.byteOffset || 0) +
        (audioData.byteLength || audioData.length || 0),
    );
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
      const response = await window.api.generateSpeech({
        text,
        langCode: language,
      });

      if (!response.success) throw new Error(response.error);

      console.log(response.waveBuffer);

      const arrayBuffer = toArrayBuffer(response.waveBuffer);
      const audioCTX = new (window.AudioContext || window.webkitAudioContext)();

      audioCTX.decodeAudioData(arrayBuffer, (audiobuffer) => {
        const source = audioCTX.createBufferSource();
        source.buffer = audiobuffer;
        source.connect(audioCTX.destination);
        source.start(0);
      });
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

    const result = await window.api.generateTTS({
      text: text,
      langCode: language,
    });

    if (!result.success) {
      console.error("speech failed", result.error);
    } else {
      try {
        const audio = new Audio(result.data);
        await audio.play();
      } catch (error) {
        console.error("error loading audio", error);
      }
    }

    //window.api.openweb(`https://forvo.com/search/${text}/`);
    //await textToSpeech(text, language);
  };

  return (
    <button onClick={handleSpeak} disabled={loading}>
      {String(text ?? "Read")}
    </button>
  );
}
