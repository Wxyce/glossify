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

    const language = lang || "en";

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

async function checkPronounciation(audioBuffer, targetWord, lang) {
    const output = await transcribe(audioBuffer,{
        language: lang,
        task: 'transcribe',
        temperature: 0.0,
        return_timestamps: false,
        output_scores: true,
        return_dict_in_generate: true,            
    });

    const cleanTarget = targetWord.trim().toLowerCase();
    const detectedText = output.text.trim().toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"");

    let acousticScore = 0;

    if (detectedText === cleanTarget) {
        //testing for score.
        const chunks = output.chunks || [];
        let totalScore = 0;
        let countedTokens = 0;

        for (const chunk of chunks) {
            if(chunk.timestamp) {
                totalScore += chunk.confidence || 0;
                countedTokens++;
            }
        }

        if (countedTokens > 0) {
            acousticScore = Math.round((totalScore/countedTokens) * 100);
        } else {
            acousticScore = 100;
        }

    } else {
        //setting to 0 if it doesn't match
        acousticScore = 0
    }

    return {
        score: acousticScore,
        detectedText: detectedText || "unknown",
        passed: acousticScore >= 80,
    }
}

module.exports = {
    transcribe,
    getTranscriber
}