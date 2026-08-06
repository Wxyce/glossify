const ort = require("onnxruntime-node");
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
const { default: wavefile } = require("wavefile");

let session = null;

//helpers
function getFile(fileName) {
  return app.isPackaged
    ? path.join(process.resourcesPath, "model", fileName)
    : path.join(__dirname, "model", fileName);
}

function createTensor(audio) {
  return new ort.Tensor("float32", audio, [1, audio.length]);
}

async function processPronunciation(audio, text, langCode) {
  if (!session) {
    const modelPath = getFile("model.onnx");
    console.log("Exists:", fs.existsSync(modelPath));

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

  //generating user said audio to phoneme
  const input = createTensor(audio);
  const result = await session.run({ input_values: input });

  //generating target to phoneme
  const genBuffer = generateTTS(text);

  //debug to see inputs and outputs
  console.log("Inputs for model:", session.inputNames);
  console.log("Outputs for model:", session.outputNames);

  const phonemesAudio = decode(result);
  const phonemeTarget = phonemizeTarget(text, langCode);

  //scoring the phonemized target with the phonemized audio
  const score = await scorePronunciation(phonemesAudio, phonemeTarget);

  return score;
}

async function phonemizeTarget(text, langCode) {
  if (!session) {
    const modelPath = getFile("model.onnx");
    console.log("Exists:", fs.existsSync(modelPath));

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

  const ttsBuffer = generateTTS(text, langCode).buffer;

  //setting audio buffer to the tts buffer
  const input = createTensor(ttsBuffer);
  const result = await session.run({ input_values: input });

  //debug to see inputs and outputs
  console.log("Inputs for model:", session.inputNames);
  console.log("Outputs for model:", session.outputNames);

  const phonemesAudio = decode(result);

  //add the results to the database.
  const databaseCache = database.createTTSCache(
    text,
    langCode,
    phonemesAudio,
    ttsBuffer,
  );

  //returns the phoneme of the word
  return databaseCache.phoneme;
}

module.exports = {
  getFile,
  processPronunciation,
};
