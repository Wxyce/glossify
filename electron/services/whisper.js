const { pipeline } = require("@huggingface/transformers");
const g2p = require("./pronunciation/g2pService.cjs");
const { scorePronunciation } = require("./pronunciation/scoringService");

let transcriber = null;
let pronouceRec = null;

async function getTranscriber() {
  if (!transcriber) {
    transcriber = await pipeline(
      "automatic-speech-recognition",
      "Xenova/whisper-small",
    );
  }

  return transcriber;
}

async function getPronounceModel() {
  if (!pronouceRec) {
    pronouceRec = await pipeline(
      "automatic-speech-recognition",
      "onnx-community/wav2vec2-lv-60-espeak-cv-ft-ONNX",
    );
  }

  return pronouceRec;
}

async function transcribe(audioBuffer, lang) {
  const model = await getTranscriber();

  const language = lang || "en";

  try {
    return await model(audioBuffer, {
      chunk_length_s: 30,
      language,
      task: "transcribe",
      return_timestamps: "word",
      return_dict_in_generate: true,
      output_scores: true,
    });
  } catch (error) {
    console.error(error);
    throw error;
  }
}

async function transcribePhonemes(audioBuffer) {
  const model = await getPronounceModel();

  try {
    const result = await model(audioBuffer);
    return result.text || "";
  } catch (error) {
    console.error("error transcribing phonemes:", error.message);
    console.error("error transcribing phonemes:", error.stack);
    throw error;
  }
}

async function checkPronounciation(audioBuffer, targetWord, lang) {
  const spoken = await transcribePhonemes(audioBuffer);
  const spokenTokens = String(spoken || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  let targetTokens = [];

  try {
    //same offline g2p source the onnx pipeline uses, so both paths agree
    const target = await g2p.getTargetPhonemes(targetWord, lang);
    targetTokens = target.tokens;
  } catch (error) {
    console.error(
      "[whisper] could not determine target phonemes:",
      error.message,
    );
  }

  return scorePronunciation(spokenTokens, targetTokens);
}

module.exports = {
  transcribe,
  getTranscriber,
  transcribePhonemes,
  checkPronounciation,
};
