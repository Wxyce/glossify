import { useRef, useState } from "react";

const audioConstraints = {
    audio: {
        sampleRate: 16000,
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true
    }
}

export function Recording({ selectedLanguage }) {

    const [isRecording, setRecording] = useState(false);
    const recorderRef = useRef(null);
    const chunksRef = useRef([]);

    async function startRecording() {
        try {
            if(isRecording) {
                recorderRef.current?.stop();
                return;
            }

            const stream = await navigator.mediaDevices.getUserMedia(audioConstraints);

            recorderRef.current = new MediaRecorder(stream); 

            recorderRef.current.ondataavailable = (event) => {
                chunksRef.current.push(event.data);
            };

            //when the recording is stopped:
            recorderRef.current.onstop = async () => {
                setRecording(false);

                try {
                        const audioBlob = new Blob(chunksRef.current, {
                        type: "audio/webm"
                    })

                    chunksRef.current = [];

                    //setting format for whisper 
                    const arrayBuffer = await audioBlob.arrayBuffer();
                    const audioContext = new AudioContext({sampleRate: 16000});
                    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

                    //removing background noise
                    const offlineContext = new OfflineAudioContext(
                        audioBuffer.numberOfChannels,
                        audioBuffer.length,
                        audioBuffer.sampleRate
                    )
                    const source = offlineContext.createBufferSource();
                    source.buffer = audioBuffer;

                    //filter for human frequence
                    const highPassFilter = offlineContext.createBiquadFilter();
                    highPassFilter.type = 'highpass';
                    highPassFilter.frequency.value = 300;

                    const lowPassFilter = offlineContext.createBiquadFilter();
                    lowPassFilter.type = 'lowpass';
                    lowPassFilter.frequency.value = 3400;

                    source.connect(highPassFilter);
                    highPassFilter.connect(lowPassFilter);
                    lowPassFilter.connect(offlineContext.destination);

                    source.start(0);
                    const renderedBuffer = await offlineContext.startRendering();

                    await audioContext.close();

                    const audioData = renderedBuffer.getChannelData(0);

                    const result = await window.api.transcribe(audioData, selectedLanguage);
                    console.log(result);
                } finally {
                    stream.getTracks().forEach(track => track.stop());                    
                }
            }
            recorderRef.current.start();
            setRecording(true);

        }catch (error) {
            console.error("audio stream blocked", error);
        }
    }

    return (
        <button onClick={startRecording}>{isRecording ? "Stop" : "Start"}</button>
    )
}
