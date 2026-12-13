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
  if (vocab) return vocab;

  const vocabPath = getFile("vocab.json");
  vocab = JSON.parse(fs.readFileSync(vocabPath, "utf-8"));
  idToToken = Object.fromEntries(
    Object.entries(vocab).map(([token, id]) => [id, token]),
  );

  return vocab;
}

function getVocab() {
  return loadVocab();
}

function isSpecialToken(token) {
  return (
    token === "<pad>" ||
    token === "<s>" ||
    token === "</s>" ||
    token === "<unk>" ||
    token === "??"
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
  loadVocab();

  const tokens = [];
  let previous = null;

  for (const frame of frames) {
    const id = argmax(frame);

    //blank token, keep it as the previous id so repeated phonemes collapse
    if (id === 0) {
      previous = id;
      continue;
    }

    if (id !== previous) {
      const token = idToToken[id];

      if (token && !isSpecialToken(token)) {
        tokens.push(token);
      }
    }

    previous = id;
  }

  return tokens;
}

function decode(inference) {
  const frames = tensorToFrames(inference.logits);
  const tokens = decodeCTC(frames);

  return {
    tokens,
    text: tokens.join(" "),
  };
}

module.exports = {
  decode,
  getVocab,
  loadVocab,
};
