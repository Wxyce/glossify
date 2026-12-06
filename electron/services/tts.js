const { pipeline } = require("@huggingface/transformers");
const { WaveFile } = require("wavefile");
const decode = require("@audio/decode-mp3").default;
const { transliterate } = require("transliteration");
const { EdgeTTS } = require("edge-tts-universal");
const database = require("./database/database.js");

const VOICE_MAP = {
  en: "en-US-AvaNeural",
  es: "es-ES-AlvaroNeural",
  fr: "fr-FR-DeniseNeural",
  ja: "ja-JP-NanamiNeural",
  ko: "ko-KR-SunHiNeural",
  zh: "zh-CN-XiaoxiaoNeural",
};

const MAX_TTS_CHARS = 450;

let tts = null;

//turning mp3 to wav buffer
async function processAudio(inputBuffer) {
  const { channelData, sampleRate } = await decode(inputBuffer);

  console.log("##### inside of process audio:");
  console.log(sampleRate);
  console.log(channelData.length);
  console.log(channelData[0].length);

  let pcmData = channelData[0];

  const wav = new WaveFile();
  wav.fromScratch(1, sampleRate, "32f", pcmData);
  wav.toSampleRate(16000, { method: "cubic" });
  wav.toBitDepth("16");

  return Buffer.from(wav.toBuffer());
}

//now we are using edgetts and hopefully this works super smooth.
async function generateTTS(text, langCode) {
  //check if it exists in database first
  const databaseResult = await database.getTTSCache({
    text,
    language: langCode,
  });
  if (databaseResult.found) {
    return {
      success: true,
      data: {
        buffer: databaseResult.buffer,
        phoneme: databaseResult.phoneme,
        id: databaseResult.id,
      },
    };
  }

  try {
    const normalizedLang = String(langCode || "").toLowerCase();
    const voiceCode = VOICE_MAP[normalizedLang] || VOICE_MAP.en;
    const cleanText = String(text || "").trim();

    if (!cleanText) {
      throw new Error("No text provided for TTS");
    }

    if (cleanText.length > MAX_TTS_CHARS) {
      throw new Error(
        `Text too long for one TTS request (${cleanText.length} chars). Split it before sending.`,
      );
    }

    const tts = new EdgeTTS(cleanText, voiceCode);
    const ttsResult = await tts.synthesize();

    const arrayBuffer = await ttsResult.audio.arrayBuffer();
    const mp3Buffer = Buffer.from(arrayBuffer);

    console.log("######################## mp3Buffer results");
    console.log("mp3buffer leng:", mp3Buffer.length);
    console.log(mp3Buffer.slice(0, 8));

    //turn it to a wav 16000hz
    const waveAudioBuffer = await processAudio(mp3Buffer);
    console.log("$$$$$$$$$$$$$ wave file:", waveAudioBuffer.slice(0, 16));
    //add it to the database
    const cacheRow = await database.createTTSCache({
      text: text,
      language: langCode,
      phoneme: "",
      buffer: waveAudioBuffer,
    });

    return {
      success: true,
      data: {
        buffer: waveAudioBuffer,
        phoneme: null,
        id: cacheRow.lastInsertRowid,
      },
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

module.exports = {
  generateTTS,
};
