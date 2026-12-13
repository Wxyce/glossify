const ort = require("onnxruntime-node");
const { WaveFile } = require("wavefile");
const fs = require("fs");
const path = require("path");
const { app } = require("electron");

const database = require("../database/database.js");
const { decode, getVocab } = require("./decodeService");
const alignment = require("./alignmentService");
const { generateTTS } = require("../tts.js");
const g2p = require("./g2pService.cjs");

let session = null;

function getFile(fileName) {
  return app.isPackaged
    ? path.join(process.resourcesPath, "model", fileName)
    : path.join(__dirname, "model", fileName);
}

async function getSession() {
  if (session) return session;

  const modelPath = getFile("model.onnx");

  if (!fs.existsSync(modelPath)) {
    throw new Error(`Pronunciation model not found at ${modelPath}`);
  }

  session = await ort.InferenceSession.create(modelPath);
  return session;
}

function createTensor(audio) {
  return new ort.Tensor("float32", audio, [1, audio.length]);
}

function bufferToFloat32(wavBuffer) {
  const wav = new WaveFile(wavBuffer);
  wav.toBitDepth("32f");

  const samples = wav.getSamples(false, Float32Array);
  const channelData = Array.isArray(samples) ? samples[0] : samples;

  return channelData;
}

function tokensFromCachedPhoneme(phoneme) {
  if (!phoneme) return [];

  if (Array.isArray(phoneme)) return phoneme.filter(Boolean);

  return String(phoneme)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

//last resort: synthesize the target with EdgeTTS and read the phonemes back
//with the same model. Only used when local g2p is unavailable.
async function phonemizeTargetFromAudio(text, langCode) {
  const activeSession = await getSession();

  const ttsCache = await database.getTTSCache({
    text,
    language: langCode,
  });

  let ttsBuffer;
  let ttsCacheId = null;

  if (ttsCache.found) {
    ttsBuffer = ttsCache.buffer;
    ttsCacheId = ttsCache.id;

    const cachedTokens = tokensFromCachedPhoneme(ttsCache.phoneme);

    if (cachedTokens.length) {
      return {
        tokens: cachedTokens,
        ipa: cachedTokens.join(" "),
        source: "tts-cache",
      };
    }
  } else {
    //retry once because EdgeTTS occasionally returns an empty response
    let result = await generateTTS(text, langCode);

    if (!result.success) {
      result = await generateTTS(text, langCode);
    }

    if (!result.success || !result.data?.buffer) {
      throw new Error(
        result.error || "Failed to generate TTS audio for phoneme scoring",
      );
    }

    ttsBuffer = result.data.buffer;
    ttsCacheId = result.data.id ?? null;
  }

  if (!ttsBuffer) {
    throw new Error("No TTS audio available for phoneme scoring");
  }

  const float32 = bufferToFloat32(ttsBuffer);
  const result = await activeSession.run({
    input_values: createTensor(float32),
  });

  const { tokens } = decode(result);
  const ipa = tokens.join(" ");

  if (ttsCacheId != null) {
    await database.updateTTSCachePhoneme({
      phoneme: ipa,
      key: ttsCacheId,
    });
  }

  return {
    tokens,
    ipa,
    source: "tts",
  };
}

async function getTargetPhonemes(text, langCode) {
  try {
    return await g2p.getTargetPhonemes(text, langCode);
  } catch (error) {
    console.error(
      "[pronunciation] local g2p failed, falling back to tts:",
      error.message,
    );
  }

  try {
    return await phonemizeTargetFromAudio(text, langCode);
  } catch (error) {
    console.error(
      "[pronunciation] tts fallback failed, cannot grade target:",
      error.message,
    );
    return null;
  }
}

async function processPronunciation(audio, text, langCode) {
  const activeSession = await getSession();

  //user audio -> phonemes
  const input = createTensor(audio);
  const result = await activeSession.run({ input_values: input });
  const { tokens: spokenTokens } = decode(result);

  //target text -> phonemes, fully offline unless the local path fails
  const target = await getTargetPhonemes(text, langCode);

  if (!target || !target.tokens?.length) {
    return {
      score: null,
      graded: false,
      matched: false,
      spokenPhonemes: spokenTokens.join(" "),
      targetPhoneme: "",
      targetSource: null,
      message: "could not determine the target pronunciation",
    };
  }

  //align the target against the model's posteriors instead of comparing hard
  //decoded strings, so accent/inventory differences do not fail a good attempt
  const score = alignment.scorePronunciation(
    result.logits,
    target.tokens,
    langCode,
    getVocab(),
  );

  return {
    ...score,
    spokenPhonemes: spokenTokens.join(" "),
    targetPhoneme: target.tokens.join(" "),
    targetSource: target.source,
    targetIpa: target.ipa,
  };
}

module.exports = {
  getFile,
  processPronunciation,
  getTargetPhonemes,
};
