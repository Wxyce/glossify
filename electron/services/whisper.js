const { pipeline, AutoTokenizer } = require("@huggingface/transformers");
const levenshtein = require("fast-levenshtein");
const { phonemize } = require("phonemizer");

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
  await testing();

  if (!pronouceRec) {
    pronouceRec = await pipeline(
      "automatic-speech-recognition",
      "onnx-community/wav2vec2-lv-60-espeak-cv-ft-ONNX",
    );
  }

  return pronouceRec;
}

async function testing() {
  console.log(
    "existing here ###################################################",
  );
  try {
    const tokenizer = await AutoTokenizer.from_pretrained(
      "facebook/wav2vec2-lv-60-espeak-cv-ft",
    );
    console.log("######################################### Loaded!");
  } catch (e) {
    console.error("######################################", e);
  }
}

function cleanPhomemes(text) {
  if (!text) return "";
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[\/\[\]]/g, "");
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

async function phomenizeWord(target) {
  const phomene = await phonemize(target);
  return Array.isArray(phomene) ? phomene[0] : phomene;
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
  const targetPhomene = await phomenizeWord(targetWord);
  const spoken = await transcribePhonemes(audioBuffer);

  const cleanSpoken = cleanPhomemes(spoken);
  const cleanTarget = cleanPhomemes(targetPhomene);

  if (!cleanSpoken)
    return {
      matched: false,
      score: 0,
      spokenPhomenes: "",
      targetPhomene: cleanTarget,
      message: "no speech detected",
    };

  const distance = levenshtein.get(cleanSpoken, cleanTarget);
  const maxLength = Math.max(cleanSpoken.length, cleanTarget.length);

  const score = maxLength === 0 ? 1.0 : Math.max(0, 1.0 - distance / maxLength);

  return {
    matched: score >= 0.7,
    score: Number((score * 100).toFixed(1)),
    spokenPhomenes: cleanSpoken,
    targetPhomene: cleanTarget,
    distance,
  };
}

module.exports = {
  transcribe,
  getTranscriber,
  transcribePhonemes,
  checkPronounciation,
};
