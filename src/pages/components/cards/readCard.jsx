import { useState } from "react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

let audioContext = null;

function getAudioContext() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
      throw new Error("Web Audio API is not supported");
    }

    audioContext = new AudioContextClass();
  }

  return audioContext;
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

async function playTtsAudio(rawAudioBuffer) {
  if (!rawAudioBuffer) {
    throw new Error("missing audio buffer from backend");
  }

  const ctx = getAudioContext();
  const arrayBuffer = toArrayBuffer(rawAudioBuffer);
  const decodedAudioBuffer = await ctx.decodeAudioData(arrayBuffer);

  return playAudioBuffer(decodedAudioBuffer);
}

export function ReadButton({ text, language }) {
  const [loading, setLoading] = useState(false);

  const handleSpeak = async (event) => {
    event.stopPropagation();

    if (loading) return;

    setLoading(true);

    try {
      const response = await window.api.generateTTS({
        text,
        langCode: language,
      });

      if (!response?.success) {
        console.error("speech failed", response?.error);
        return;
      }

      await playTtsAudio(response.data?.buffer);
    } catch (error) {
      console.error("error playing pronunciation", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DropdownMenuItem onClick={handleSpeak} disabled={loading}>
      Hear Pronunciation
    </DropdownMenuItem>
  );
}
