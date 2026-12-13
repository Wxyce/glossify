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

function PronunciationScore({ result }) {
  if (!result?.success || !result.data) return null;

  const {
    score,
    graded,
    matched,
    spokenPhonemes,
    targetPhoneme,
    perPhoneme,
  } = result.data;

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
  const chunksRef = useRef([]);

  //a new word should not keep the previous attempt's score
  useEffect(() => {
    setResult(null);
  }, [word]);

  //timer logic for the hold threshold
  const holdTimeoutRef = useRef(null);
  const isHolding = useRef(false);

  const HOLD_THRESHOLD = 400;

  async function handleRecording() {
    if (isRecording) {
      recorderRef.current?.stop();
      return;
    }

    setResult(null);

    let stream = null;

    try {
      stream = await navigator.mediaDevices.getUserMedia(audioConstraints);
      onMicrophoneStream?.(stream);

      recorderRef.current = new MediaRecorder(stream);

      recorderRef.current.ondataavailable = (event) => {
        chunksRef.current.push(event.data);
      };

      //when the recording is stopped:
      recorderRef.current.onstop = async () => {
        setRecording(false);

        //the blob already holds the audio, so release the mic right away
        stream.getTracks().forEach((track) => track.stop());
        onMicrophoneStream?.(null);

        try {
          const audioBlob = new Blob(chunksRef.current, {
            type: "audio/webm",
          });

          chunksRef.current = [];

          //setting format for whisper
          const arrayBuffer = await audioBlob.arrayBuffer();
          const audioContext = new AudioContext({ sampleRate: 16000 });
          const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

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
          highPassFilter.frequency.value = 300;

          const lowPassFilter = offlineContext.createBiquadFilter();
          lowPassFilter.type = "lowpass";
          lowPassFilter.frequency.value = 3400;

          source.connect(highPassFilter);
          highPassFilter.connect(lowPassFilter);
          lowPassFilter.connect(offlineContext.destination);

          source.start(0);
          const renderedBuffer = await offlineContext.startRendering();

          await audioContext.close();

          const audioData = renderedBuffer.getChannelData(0);

          const pronunciation = await window.api.processPronunciation({
            audioBuffer: audioData,
            text: word,
            langCode: selectedLanguage,
          });
          setResult(pronunciation);
          onFinished(pronunciation);
        } catch (error) {
          console.error("failed to process recording", error);
        }
      };
      recorderRef.current.start();
      setRecording(true);
    } catch (error) {
      console.error("audio stream blocked", error);
      stream?.getTracks().forEach((track) => track.stop());
      onMicrophoneStream?.(null);
    }
  }

  //recording hotkeys

  //recording logic with held or not held c
  //preventing accidental helds on recording

  useHotkeys(
    "c",
    (event) => {
      if (event.repeat) return;

      isHolding.current = false;

      holdTimeoutRef.current = setTimeout(() => {
        isHolding.current = true;

        //start the recording when held
        handleRecording();
      }, HOLD_THRESHOLD);
    },
    { keydown: true },
  );

  useHotkeys(
    "c",
    () => {
      if (holdTimeoutRef.current) {
        clearTimeout(holdTimeoutRef.current);
      }

      if (!isHolding.current) {
        //do nothing if it isn't a hold
        return;
      } else {
        //stops recording when no held
        handleRecording();
      }
    },
    { keyup: true },
  );

  return (
    <div className="relative">
      <Button variant="outline" size="icon" onClick={handleRecording}>
        {isRecording ? <MicOff /> : <Mic />}
      </Button>
      <PronunciationScore result={result} />
    </div>
  );
}
