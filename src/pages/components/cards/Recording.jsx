import { useHotkeys } from "react-hotkeys-hook";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { Check, Mic, MicOff, X } from "lucide-react";

const audioConstraints = {
  audio: {
    sampleRate: 16000,
    channelCount: 1,
    echoCancellation: true,
    noiseSuppression: true,
  },
};

//same pass threshold used by the alignment scorer
const PASS_SCORE = 0.45;

const isButtonFocused = () => document.activeElement?.tagName === "BUTTON";

function PronunciationScore({ result }) {
  if (!result?.success || !result.data) return null;

  const { score, graded, matched, spokenPhonemes, targetPhoneme, perPhoneme } =
    result.data;

  //the target could not be phonemized, so there is no meaningful score
  if (graded === false || score == null) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <Badge
              variant="outline"
              className="absolute -top-7 left-1/2 -translate-x-1/2 text-muted-foreground"
            >
              not graded
            </Badge>
          }
        />
        <TooltipContent side="top">
          Could not determine the target pronunciation.
        </TooltipContent>
      </Tooltip>
    );
  }

  const percent = Math.round(score * 100);
  const passed = matched ?? score >= PASS_SCORE;

  const targetParts = String(targetPhoneme || "")
    .split(/\s+/)
    .filter(Boolean);
  const weakPhonemes = targetParts.filter(
    (phoneme, index) => (perPhoneme?.[index] ?? 1) < 0.3,
  );

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Badge
            variant={passed ? "default" : "destructive"}
            className="absolute -top-7 left-1/2 -translate-x-1/2"
          >
            {passed ? <Check /> : <X />}
            {percent}%
          </Badge>
        }
      />
      <TooltipContent side="top" className="flex-col items-start gap-0.5">
        <span>You: {spokenPhonemes || "—"}</span>
        <span>Target: {targetPhoneme || "—"}</span>
        {weakPhonemes.length > 0 && (
          <span className="text-destructive">
            Weak: {weakPhonemes.join(" ")}
          </span>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

export function Recording({
  selectedLanguage,
  onFinished,
  word,
  onMicrophoneStream,
}) {
  const [isRecording, setRecording] = useState(false);
  const [result, setResult] = useState(null);

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const statusRef = useRef("idle"); // idle, requesting, recording
  const requestIdRef = useRef(0);
  const attemptIdRef = useRef(0);
  const chunksRef = useRef([]);
  const unmountedRef = useRef(false);

  //use latest microphone stream
  const onMicrophoneStreamRef = useRef(onMicrophoneStream);
  onMicrophoneStreamRef.current = onMicrophoneStream;

  //a new word should not keep the previous attempt's score
  useEffect(() => {
    attemptIdRef.current += 1;
    setResult(null);
  }, [word]);

  //timer logic for the hold threshold
  const holdTimeoutRef = useRef(null);
  const isHolding = useRef(false);

  const HOLD_THRESHOLD = 400;

  async function startRecording() {
    if (statusRef.current !== "idle") return;

    statusRef.current = "requesting";
    const requestedId = ++requestIdRef.current;
    const attemptId = ++attemptIdRef.current;
    chunksRef.current = [];

    setResult(null);

    let stream = null;

    try {
      stream = await navigator.mediaDevices.getUserMedia(audioConstraints);

      //cancelled by key release or unmount while waiting for the mic
      if (requestedId !== requestIdRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      onMicrophoneStreamRef.current?.(stream);

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        chunksRef.current.push(event.data);
      };

      //when the recording is stopped:
      recorder.onstop = async () => {
        statusRef.current = "idle";
        recorderRef.current = null;
        streamRef.current = null;
        setRecording(false);

        //release the mic
        stream.getTracks().forEach((track) => track.stop());
        onMicrophoneStreamRef.current?.(null);

        const isStale = () =>
          unmountedRef.current || attemptId !== attemptIdRef.current;

        if (isStale()) return;

        let audioContext = null;

        try {
          const audioBlob = new Blob(chunksRef.current, {
            type: "audio/webm",
          });

          chunksRef.current = [];

          //encode the recording for pronunciation processing
          const arrayBuffer = await audioBlob.arrayBuffer();
          if (isStale()) return;

          audioContext = new AudioContext({ sampleRate: 16000 });
          const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
          if (isStale()) return;

          //removing background noise
          const offlineContext = new OfflineAudioContext(
            1,
            Math.ceil(audioBuffer.duration * 16000),
            16000,
          );
          const source = offlineContext.createBufferSource();
          source.buffer = audioBuffer;

          //filter for human frequence
          const highPassFilter = offlineContext.createBiquadFilter();
          highPassFilter.type = "highpass";
          highPassFilter.frequency.value = 80;

          source.connect(highPassFilter);
          highPassFilter.connect(offlineContext.destination);

          source.start(0);
          const renderedBuffer = await offlineContext.startRendering();
          if (isStale()) return;

          const audioData = renderedBuffer.getChannelData(0);

          const pronunciation = await window.api.processPronunciation({
            audioBuffer: audioData,
            text: word,
            langCode: selectedLanguage,
          });

          if (isStale()) return;

          setResult(pronunciation);
          onFinished?.(pronunciation);
        } catch (error) {
          if (isStale()) return;
          console.error("failed to process recording", error);
        } finally {
          await audioContext?.close().catch(() => {});
        }
      };

      recorder.start();
      statusRef.current = "recording";
      setRecording(true);
    } catch (error) {
      if (requestedId !== requestIdRef.current) return;

      statusRef.current = "idle";
      streamRef.current = null;
      stream?.getTracks().forEach((track) => track.stop());
      onMicrophoneStreamRef.current?.(null);

      console.error("audio stream blocked", error);
    }
  }

  function stopRecording() {
    if (statusRef.current === "requesting") {
      requestIdRef.current++;
      statusRef.current = "idle";
      return;
    }

    if (statusRef.current !== "recording") return;

    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
  }

  useEffect(() => {
    unmountedRef.current = false;

    return () => {
      unmountedRef.current = true;

      if (holdTimeoutRef.current) {
        clearTimeout(holdTimeoutRef.current);
        holdTimeoutRef.current = null;
      }

      requestIdRef.current++;
      attemptIdRef.current++;
      statusRef.current = "idle";

      const recorder = recorderRef.current;
      recorderRef.current = null;
      if (recorder) {
        recorder.onstop = null;
        if (recorder.state !== "inactive") {
          try {
            recorder.stop();
          } catch {
            //already stopping
          }
        }
      }

      const stream = streamRef.current;
      streamRef.current = null;
      stream?.getTracks().forEach((track) => track.stop());

      onMicrophoneStreamRef.current?.(null);
    };
  }, []);

  //recording hotkeys

  //recording logic with held or not held c
  //preventing accidental helds on recording
  //start recording key down
  useHotkeys(
    "c",
    (event) => {
      if (event.repeat) return;

      if (holdTimeoutRef.current) clearTimeout(holdTimeoutRef.current);
      isHolding.current = false;

      holdTimeoutRef.current = setTimeout(() => {
        holdTimeoutRef.current = null;
        isHolding.current = true;

        startRecording();
      }, HOLD_THRESHOLD);
    },
    { keydown: true, ignoreEventWhen: isButtonFocused },
  );
  //stop recording, keyup
  useHotkeys(
    "c",
    () => {
      if (holdTimeoutRef.current) {
        clearTimeout(holdTimeoutRef.current);
        holdTimeoutRef.current = null;
      }

      if (!isHolding.current) {
        return;
      }

      isHolding.current = false;
      stopRecording();
    },
    { keyup: true },
  );

  const handleButtonClick = () => {
    if (statusRef.current === "idle") {
      startRecording();
    } else {
      stopRecording();
    }
  };

  return (
    <div className="relative">
      <Button variant="outline" size="icon" onClick={handleButtonClick}>
        {isRecording ? <MicOff /> : <Mic />}
      </Button>
      <PronunciationScore result={result} />
    </div>
  );
}
