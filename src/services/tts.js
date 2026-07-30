const { pipeline } = require("@huggingface/transformers");
const { KokoroTTS } = require("kokoro-js");
const wavefile = require("wavefile");
const { WaveFile } = require("wavefile");
const { transliterate } = require("transliteration");

const VOICE_MAP = {
  en: "af_heart",
  es: "ef_dora",
  fr: "ff_siwis",
  ja: "jf_alpha",
  ko: "kf_alpha",
  zh: "zf_xiaobei",
};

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

module.exports = {
  initTTS,
  initKoreanTTS,
  generateSpeech,
};
