const { pipeline } = require("@huggingface/transformers");
const { KokoroTTS } = require("kokoro-js");
const wavefile = require("wavefile");
const { WaveFile } = require("wavefile");
const { transliterate } = require("transliteration");
const { EdgeTTS } = require("edge-tts-universal");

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
let koreanSynth = null;

//loading the tts model
async function initTTS() {
  if (!tts) {
    tts = await KokoroTTS.from_pretrained(
      "onnx-community/Kokoro-82M-v1.0-ONNX",
      {
        dtype: "q8",
        device: "cpu",
      },
    );
  }
}

//loading tts model for korean
async function initKoreanTTS() {
  if (!koreanSynth) {
    try {
      koreanSynth = await pipeline("text-to-speech", "Xenova/mms-tts-kor", {
        dtype: "q8",
        device: "cpu",
        tokenizer_options: { force_compiled_tokenizer: false },
      });
    } catch (error) {
      console.error("error loading korean model:", error);
    }
  }
}

//korean text to speech
async function generateKoreanSpeech(text) {
  try {
    await initKoreanTTS();

    if (!koreanSynth) {
      throw new Error("korean tts model is not loaded");
    }

    const cleanText = transliterate(text);
    if (!cleanText) throw new Error("No korean text left to speak");

    const result = await koreanSynth(cleanText);

    const sampleRate = result.sampling_rate || 16000;
    const rawAudioData = result.audio;

    const wav = new wavefile.WaveFile();
    wav.fromScratch(1, sampleRate, "32f", rawAudioData);

    return {
      success: true,
      waveBuffer: wav.toBuffer(),
    };
  } catch (error) {
    console.error("errror generating korean speech", error);
    return { success: false, error: error.message };
  }
}

//english, japanese, chinese, french, spanish text to speech
async function generateKokoroSpeech(text, langCode) {
  try {
    await initTTS();

    const voice = VOICE_MAP[String(langCode || "").toLowerCase()] || "af_heart";
    const result = await tts.generate(text, { voice });
    const sampleRate = result.sampling_rate || result.sample_rate || 24000;
    const wav = new WaveFile();
    wav.fromScratch(1, sampleRate, "32f", result.audio);

    return { success: true, waveBuffer: wav.toBuffer(), sampleRate };
  } catch (error) {
    console.error("TTS generated failed:", error);
    return { success: false, error: error.message };
  }
}

//seperating korena text to another model.
async function generateSpeech(text, langCode) {
  console.log("################## tts is going to say:", text);
  const code = String(langCode || "").toLowerCase();
  if (code.startsWith("ko")) return await generateKoreanSpeech(text);
  return await generateKokoroSpeech(text, langCode);
}

//now we are using edgetts and hopefully this works super smooth.
async function generateTTS(text, langCode) {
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

    const audioBuffer = await tts.synthesize();
    const audioPayload = audioBuffer.audio;
    const arrayBuffer = await audioPayload.arrayBuffer();

    return {
      success: true,
      data: new Uint8Array(arrayBuffer),
      mimeType: "audio/mpeg",
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

module.exports = {
  initTTS,
  initKoreanTTS,
  generateSpeech,
  generateTTS,
};
