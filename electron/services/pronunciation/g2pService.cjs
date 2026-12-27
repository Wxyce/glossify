const fs = require("fs");
const path = require("path");
const { app } = require("electron");

//bump this whenever the normalization below changes so cached tokens are rebuilt
const G2P_VERSION = 1;

//app language code -> espeak-ng voice
const VOICE_MAP = {
  en: "en-us",
  es: "es",
  fr: "fr-fr",
  ja: "ja",
  ko: "ko",
  zh: "cmn",
};

//espeak wraps stress and some punctuation around phonemes, the model vocab has none of it
const STRESS = /[ˈˌ'\-]/g;

//tie bars / zero width joiners that espeak uses to glue multi-character phonemes
const IGNORED = /[\u200b\u200c\u200d\u0361\u035c]/g;

//language switch flags such as (en) or (ja)
const LANGUAGE_FLAG = /\([^)]*\)/g;

const KANJI = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

let vocabSet = null;
let vocabByLength = null;
let espeakModulePromise = null;
let kuromojiPromise = null;

function getModelPath(fileName) {
  return app.isPackaged
    ? path.join(process.resourcesPath, "model", fileName)
    : path.join(__dirname, "model", fileName);
}

function loadVocab() {
  if (vocabSet) return vocabSet;

  const vocabPath = getModelPath("vocab.json");
  const vocab = JSON.parse(fs.readFileSync(vocabPath, "utf8"));

  vocabSet = new Set(
    Object.keys(vocab).filter(
      (token) => !/^<.*>$/.test(token) && token !== "??",
    ),
  );

  //longest first so greedy splitting picks tɕ before t and ɕ
  vocabByLength = [...vocabSet].sort((a, b) => b.length - a.length);

  return vocabSet;
}

function getVoice(langCode) {
  const code = String(langCode || "en")
    .toLowerCase()
    .replace("_", "-");

  return VOICE_MAP[code] || VOICE_MAP[code.split("-")[0]] || "en-us";
}

function normalizePhoneme(piece) {
  let token = piece
    .replace(STRESS, "")
    .replace(IGNORED, "")
    .replace(/g/g, "ɡ")
    .replace(/:/g, "ː");

  if (!token) return [];

  if (vocabSet.has(token)) return [token];

  //espeak sometimes emits a phoneme the vocab only knows as smaller units
  const pieces = [];
  let index = 0;

  while (index < token.length) {
    let match = null;

    for (const candidate of vocabByLength) {
      if (candidate && token.startsWith(candidate, index)) {
        match = candidate;
        break;
      }
    }

    if (match) {
      pieces.push(match);
      index += match.length;
    } else {
      pieces.push(token[index]);
      index += 1;
    }
  }

  return pieces;
}

function parseEspeakOutput(raw) {
  loadVocab();

  const cleaned = String(raw || "")
    .replace(LANGUAGE_FLAG, " ")
    .replace(/\r?\n/g, " ");

  const tokens = [];

  for (const word of cleaned.split(/\s+/)) {
    for (const piece of word.split("|")) {
      const trimmed = piece.trim();
      if (!trimmed) continue;
      tokens.push(...normalizePhoneme(trimmed));
    }
  }

  return tokens;
}

async function loadEspeak() {
  if (!espeakModulePromise) {
    espeakModulePromise = import("espeak-ng");
  }

  const module = await espeakModulePromise;
  return module.default || module;
}

async function espeakPhonemes(text, voice) {
  const ESpeakNg = await loadEspeak();

  const moduleArg = { preRun: [] };

  //espeak reads files as UTF-8, so feed it through its virtual filesystem
  //instead of an argument to keep CJK and quotes intact on every platform
  moduleArg.preRun.push(() => {
    moduleArg.FS.writeFile("/input.txt", new TextEncoder().encode(text));
  });

  moduleArg.arguments = [
    "-q",
    "-b",
    "1",
    "-v",
    voice,
    "-f",
    "/input.txt",
    "--phonout",
    "/out.txt",
    "--ipa",
    "--sep=|",
  ];

  const instance = await ESpeakNg(moduleArg);

  return instance.FS.readFile("/out.txt", { encoding: "utf8" });
}

function getKuromojiDictPath() {
  try {
    const packagePath = require.resolve("kuromoji/package.json");
    return path.join(path.dirname(packagePath), "dict");
  } catch {
    return path.join(
      __dirname,
      "..",
      "..",
      "..",
      "node_modules",
      "kuromoji",
      "dict",
    );
  }
}

async function loadKuromoji() {
  if (!kuromojiPromise) {
    kuromojiPromise = (async () => {
      const kuromoji = require("kuromoji");
      const dicPath = getKuromojiDictPath();

      return new Promise((resolve, reject) => {
        kuromoji.builder({ dicPath }).build((error, tokenizer) => {
          if (error) reject(error);
          else resolve(tokenizer);
        });
      });
    })();
  }

  return kuromojiPromise;
}

async function japaneseReading(text) {
  if (!KANJI.test(text)) return text;

  //espeak has no kanji dictionary, but it reads katakana, so let kuromoji
  //turn kanji into its katakana reading first
  try {
    const tokenizer = await loadKuromoji();
    const tokens = tokenizer.tokenize(text);

    return tokens
      .map(
        (token) =>
          token.pronunciation || token.reading || token.surface_form || "",
      )
      .join("");
  } catch (error) {
    console.error("[g2p] kuromoji unavailable, using raw text:", error.message);
    return text;
  }
}

//pure phonemization, no database access so it can be tested outside electron
async function phonemizeToTokens(text, langCode) {
  const clean = String(text || "").trim();

  if (!clean) {
    throw new Error("No text provided for phonemization");
  }

  loadVocab();

  const language = String(langCode || "en").toLowerCase();
  const voice = getVoice(language);

  //the reference tokenizer lowercases before phonemizing
  const normalized = clean.toLowerCase();
  const input = voice === "ja" ? await japaneseReading(normalized) : normalized;
  const raw = await espeakPhonemes(input, voice);
  const tokens = parseEspeakOutput(raw);

  return {
    tokens,
    ipa: tokens.join(" "),
    voice,
    input,
  };
}

async function readCache({ text, language, voice }) {
  try {
    const database = require("../database/database.js");

    return await database.getG2PCache({
      text,
      language,
      voice,
      version: G2P_VERSION,
    });
  } catch (error) {
    //cache is an optimization, never let it break grading
    console.error("[g2p] cache read failed:", error.message);
    return { found: false };
  }
}

async function writeCache({ text, language, voice, tokens, ipa }) {
  try {
    const database = require("../database/database.js");

    await database.createG2PCache({
      text,
      language,
      voice,
      version: G2P_VERSION,
      tokens,
      ipa,
    });
  } catch (error) {
    console.error("[g2p] cache write failed:", error.message);
  }
}

async function getTargetPhonemes(text, langCode) {
  const clean = String(text || "").trim();

  if (!clean) {
    throw new Error("No text provided for phonemization");
  }

  const language = String(langCode || "en").toLowerCase();
  const voice = getVoice(language);

  const cached = await readCache({ text: clean, language, voice });

  if (cached.found && Array.isArray(cached.tokens) && cached.tokens.length) {
    return {
      tokens: cached.tokens,
      ipa: cached.ipa,
      voice,
      source: "cache",
    };
  }

  const result = await phonemizeToTokens(clean, language);

  if (!result.tokens.length) {
    throw new Error(`eSpeak returned no phonemes for "${clean}" (${voice})`);
  }

  await writeCache({
    text: clean,
    language,
    voice,
    tokens: result.tokens,
    ipa: result.ipa,
  });

  return {
    ...result,
    source: "espeak",
  };
}

module.exports = {
  G2P_VERSION,
  getVoice,
  parseEspeakOutput,
  phonemizeToTokens,
  getTargetPhonemes,
};
