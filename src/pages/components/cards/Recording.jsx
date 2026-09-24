import { useHotkeys } from "react-hotkeys-hook";
import { useRef, useState } from "react";

const audioConstraints = {
  audio: {
    sampleRate: 16000,
    channelCount: 1,
    echoCancellation: true,
    noiseSuppression: true,
  },
};

export function Recording({ selectedLanguage, onFinished, word }) {
  const [isRecording, setRecording] = useState(false);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);

  //timer logic for the hold threshold
  const holdTimeoutRef = useRef(null);
  const isHolding = useRef(false);

  const HOLD_THRESHOLD = 400;

  async function handleRecording() {
    try {
      if (isRecording) {
        recorderRef.current?.stop();
        return;
      }

      const stream =
        await navigator.mediaDevices.getUserMedia(audioConstraints);

      recorderRef.current = new MediaRecorder(stream);

      recorderRef.current.ondataavailable = (event) => {
        chunksRef.current.push(event.data);
      };

      //when the recording is stopped:
      recorderRef.current.onstop = async () => {
        setRecording(false);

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

          const result = await window.api.processPronunciation({
            audioBuffer: audioData,
            text: word,
            langCode: selectedLanguage,
          });
          console.log(result);
          onFinished(result);
        } finally {
          stream.getTracks().forEach((track) => track.stop());
        }
      };
      recorderRef.current.start();
      setRecording(true);
    } catch (error) {
      console.error("audio stream blocked", error);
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
    <button onClick={handleRecording}>{isRecording ? "Stop" : "Start"}</button>
  );
}
