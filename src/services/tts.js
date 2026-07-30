const { pipeline } = require("@huggingface/transformers");
const { WaveFile } = require("wavefile");

const LANGUAGE_CONFIGS = {
  en: { voice: "af_heart", lang_code: "en-us" },
  es: { voice: "ef_dora", lang_code: "es" },
  fr: { voice: "ff_siwis", lang_code: "fr-fr" },
  ja: { voice: "jf_alpha", lang_code: "ja" },
  ko: { voice: "kf_alpha", lang_code: "ko" },
  zh: { voice: "zf_xiaobei", lang_code: "zh" },
};

let synthesiser = null;

//loading the tts model
async function initTTS() {
  if (!synthesiser) {
    synthesiser = await pipeline(
      "text-to-speech",
      "onnx-community/Kokoro-82M-v1.0-ONNX",
      {
        dtype: "q8",
      },
    );
  }
}

async function generateSpeech(text, langCode) {
  try {
    await initTTS();

    const config = LANGUAGE_CONFIGS[langCode];
    if (!config) throw new Error(`unsupported language code: ${langCode}`);

    const output = await synthesiser(text, {
      speakerId: config.voice,
      language: config.lang_code,
    });

    const sampleRate = output.sample_rate || 24000;
    const rawAudioData = output.audio;

    const wav = new WaveFile();
    wav.fromScratch(1, sampleRate, "32f", rawAudioData);

    return { success: true, waveBuffer: wav.toBuffer(), sampleRate };
  } catch (error) {
    console.error("TTS generated failed:", error);
    return { success: false, error: error.message };
  }
}

module.exports = {
  initTTS,
  generateSpeech,
};
