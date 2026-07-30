import { useState, useEffect } from "react";

export function ReadButton({text, language}) {
  
  const [voices, setVoices] = useState([]);
  const [currentVoice, setCurrentVoice] = useState("");

  const handleSpeech = () => {
    const utterance = new SpeechSynthesisUtterance(text);

    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    
    const chosenVoice = voices.find((voice) => voice.name === currentVoice);
    if (chosenVoice) {
      utterance.voice = chosenVoice;
    }

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  useEffect(() => {
    const loadVoices = () => {
      const speechVoices = window.speechSynthesis.getVoices();
      setVoices(speechVoices);
      if (speechVoices.length > 0 && !currentVoice) {
        setCurrentVoice(speechVoices[0].name);
      } 
    };

    loadVoices();

    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, [currentVoice]);

  return (
    <>
      <select
        value={currentVoice}
        onChange={(event) => setCurrentVoice(event.target.value)}
      >
        {voices.map((voice) => (
          <option key={voice.name} value={voice.name}>
            {voice.name} ({voice.lang})
          </option>
        ))}
      </select>

      <button onClick={handleSpeech}>read</button>
    </>
    );
}
