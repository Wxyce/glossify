const ort = require("onnxruntime-node");
const { WaveFile } = require("wavefile");
const database = require("../database/database.js");

console.log("ORT VALUE:");
console.log(ort);

console.log("ORT KEYS:");
console.log(Object.keys(ort));

const fs = require("fs");
const wav = require("wav-decoder");

const path = require("path");
const { app } = require("electron");

const { decode } = require("./decodeService");
const { scorePronunciation } = require("./scoringService");
const { generateTTS } = require("../tts.js");
const { buffer } = require("stream/consumers");

let session = null;

//helpers
function getFile(fileName) {
  return app.isPackaged
    ? path.join(process.resourcesPath, "model", fileName)
    : path.join(__dirname, "model", fileName);
}

async function getSession() {
  if (!session) {
    const modelPath = getFile("model.onnx");
    console.log("exists:", fs.existsSync(modelPath));

    try {
      session = await ort.InferenceSession.create(modelPath);
      console.log("ONNX loaded successfully");
    } catch (error) {
      console.error("ONNX loading failed");
      console.error("name:", error.name);
      console.error("message:", error.message);
      console.error("stack:", error.stack);

      throw error;
    }
  }
}

function createTensor(audio) {
  return new ort.Tensor("float32", audio, [1, audio.length]);
}

async function processPronunciation(audio, text, langCode) {
  await getSession();

  //generating user said audio to phoneme
  const input = createTensor(audio);
  const result = await session.run({ input_values: input });

  //debug to see inputs and outputs
  console.log("Inputs for model:", session.inputNames);
  console.log("Outputs for model:", session.outputNames);

  const phonemesAudio = decode(result);
  const phonemeTarget = await phonemizeTarget(text, langCode);

  //scoring the phonemized target with the phonemized audio
  console.log("i am now passing through", phonemeTarget);
  const score = await scorePronunciation(phonemesAudio, phonemeTarget);

  return score;
}

function bufferToFloat32(wavBuffer) {
  const wav = new WaveFile(wavBuffer);
  wav.toBitDepth("32f");

  const samples = wav.getSamples(false, Float32Array);
  const channelData = Array.isArray(samples) ? samples[0] : samples;

  return channelData;
}

async function phonemizeTarget(text, langCode) {
  await getSession();

  //check for if the buffer is inside of the database
  const ttsCache = await database.getTTSCache({
    text: text,
    language: langCode,
  });

  let ttsBuffer;
  let ttsCacheId = null;

  if (ttsCache.found) {
    ttsBuffer = ttsCache.buffer;
    ttsCacheId = ttsCache.id;

    //if the phoneme is found we return it instead of running the rest of the code to make a phoneme
    if (ttsCache.phoneme) return ttsCache.phoneme;
  } else {
    //retrying once if the first synthesis fails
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

  //turning the buffer into float 32
  const float32 = bufferToFloat32(ttsBuffer);
  const input = createTensor(float32);
  const result = await session.run({ input_values: input });

  //debug to see inputs and outputs
  console.log("Inputs for model:", session.inputNames);
  console.log("Outputs for model:", session.outputNames);

  const phonemesAudio = decode(result);

  if (ttsCacheId != null) {
    await database.updateTTSCachePhoneme({
      phoneme: phonemesAudio,
      key: ttsCacheId,
    });
  }

  return phonemesAudio;
}

module.exports = {
  getFile,
  processPronunciation,
};
