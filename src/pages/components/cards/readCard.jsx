import { useState } from "react";

let audioCTX = null;

function getAudioContext() {
  if (!audioCTX) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCTX = new AudioContextClass();
  }
  return audioCTX;
}

async function playAudioBuffer(audioBuffer) {
  const ctx = getAudioContext();

  if (ctx.state === "suspended") {
    await ctx.resume();
  }

  const source = ctx.createBufferSource();
  source.buffer = audioBuffer;

  source.connect(ctx.destination);
  source.start(0);

  return source;
}

function toArrayBuffer(rawPayload) {
  if (rawPayload instanceof ArrayBuffer) {
    return rawPayload;
  }

  if (rawPayload && rawPayload.data && Array.isArray(rawPayload.data)) {
    return new Uint8Array(rawPayload.data).buffer;
  }

  if (ArrayBuffer.isView(rawPayload)) {
    return rawPayload.buffer.slice(
      rawPayload.byteOffset,
      rawPayload.byteOffset + rawPayload.byteLength,
    );
  }

  return new Uint8Array(rawPayload).buffer;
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
        setLoading(false);
      }
      try {
        const rawAudioBuffer = response.data.buffer;
        console.log(response.data.buffer);

        if (!rawAudioBuffer) {
          throw new Error("missing audio buffer from backend");
        }

        const ctx = getAudioContext();

        //convert raw audio buffer into arraybuffer
        const arrayBuffer = toArrayBuffer(rawAudioBuffer);
        const decodedAudioBuffer = await ctx.decodeAudioData(arrayBuffer);
        const source = await playAudioBuffer(decodedAudioBuffer);

        source.onended = () => {
          console.log("Audio playback complete");
        };
      } catch (error) {
        console.error("error loading audio", error.name);
        console.error("error loading audio", error.message);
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
