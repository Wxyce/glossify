const { pipeline } = require("@huggingface/transformers");

let transcriber = null;

async function getTranscriber() {
    if(!transcriber) {
        transcriber = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny');
    }

    return transcriber;
}

async function transcribe(audioBuffer, lang) {
    const model = await getTranscriber();

    const language = lang || "english";

    try {
        return await model(audioBuffer, {
            chunk_length_s: 30,
            language,
            task: "transcribe"
        });
    } catch (error) {
        console.error(error);
        throw error;
    }
}

module.exports = {
    transcribe,
    getTranscriber
}