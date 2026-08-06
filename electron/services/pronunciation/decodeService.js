const path = require("path");
const fs = require("fs");
const { app } = require("electron");

let vocab;
let idToToken;

function getFile(fileName) {
  return app.isPackaged
    ? path.join(process.resourcesPath, "model", fileName)
    : path.join(__dirname, "model", fileName);
}

function loadVocab() {
  const vocabPath = getFile("vocab.json");
  vocab = JSON.parse(fs.readFileSync(vocabPath, "utf-8"));
  idToToken = Object.fromEntries(
    Object.entries(vocab).map(([token, id]) => [id, token]),
  );
}

function argmax(array) {
  let max = -Infinity;
  let index = 0;

  for (let i = 0; i < array.length; i++) {
    if (array[i] > max) {
      max = array[i];
      index = i;
    }
  }

  return index;
}

function tensorToFrames(tensor) {
  const data = tensor.data;

  // [audio tracks, frames, detected phonemes]
  //EX: [1, 30, 392]
  const frames = tensor.dims[1];
  const vocabSize = tensor.dims[2];

  const output = [];

  for (let i = 0; i < frames; i++) {
    const start = i * vocabSize;

    output.push(Array.from(data.slice(start, start + vocabSize)));
  }
  return output;
}

function decodeCTC(frames) {
  vocab = loadVocab();

  const tokens = [];
  let previous = null;

  for (const frame of frames) {
    const id = argmax(frame);

    if (id === 0) {
      previous = id;
      continue;
    }

    if (id !== previous) {
      tokens.push(idToToken[id]);
    }

    previous = id;
  }

  return tokens.join(" ");
}

function decode(inference) {
  const frames = tensorToFrames(inference.logits);
  const phonemes = decodeCTC(frames);

  console.log("detected phonemes:", phonemes);
  return phonemes;
}

module.exports = { decode };
