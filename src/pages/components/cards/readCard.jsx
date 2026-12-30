import { useState } from "react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";

let activePlayback = null;
let playbackId = 0;

function closeAudioContext(context) {
  if (context && context.state !== "closed") {
    context.close().catch(() => {});
  }
}

export function stopActivePlayback() {
  playbackId += 1;

  if (!activePlayback) return;

  const { source, context } = activePlayback;
  activePlayback = null;

  source.onended = null;

  try {
    source.stop();
  } catch {
    //source could have ended
  }

  closeAudioContext(context);
}

function beginPlayback() {
  stopActivePlayback();
  return playbackId;
}

function createAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    throw new Error("Web audio api is not supported");
  }

  return new AudioContextClass();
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

async function playTtsAudio(rawAudioBuffer, requestId) {
  if (!rawAudioBuffer) {
    throw new Error("missing audio buffer from backend");
  }

  const context = createAudioContext();

  try {
    const arrayBuffer = toArrayBuffer(rawAudioBuffer);
    const decodedAudioBuffer = await context.decodeAudioData(arrayBuffer);

    if (requestId !== playbackId) {
      closeAudioContext(context);
      return;
    }

    if (context.state === "suspended") {
      await context.resume();
    }

    if (requestId !== playbackId) {
      closeAudioContext(context);
      return;
    }

    const source = context.createBufferSource();
    source.buffer = decodedAudioBuffer;
    source.connect(context.destination);

    const playback = { source, context };
    activePlayback = playback;

    source.onended = () => {
      if (activePlayback === playback) {
        activePlayback = null;
      }
      closeAudioContext(context);
    };

    source.start(0);
  } catch (error) {
    if (activePlayback?.context === context) {
      activePlayback = null;
    }
    closeAudioContext(context);
    throw error;
  }
}

export function ReadButton({ text, language }) {
  const [loading, setLoading] = useState(false);

  const handleSpeak = async (event) => {
    event.stopPropagation();

    if (loading) return;

    const requestId = beginPlayback();
    setLoading(true);

    try {
      const response = await window.api.generateTTS({
        text,
        langCode: language,
      });

      if (requestId !== playbackId) return;

      if (!response?.success) {
        throw new Error(
          response?.error || "Could not generate pronunciation audio.",
        );
      }

      await playTtsAudio(response.data?.buffer, requestId);
    } catch (error) {
      if (requestId !== playbackId) return;

      console.error("error playing pronunciation", error);
      toast.add({
        title: "Could not play pronunciation.",
        description: error?.message ?? String(error),
        type: "error",
      });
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
