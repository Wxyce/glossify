const levenshtein = require("fast-levenshtein");

async function scorePronunciation(audioPhoneme, phonemeTarget) {
  console.log(
    "##### scorePronunciation: phoneme passed through",
    phonemeTarget,
  );

  if (!audioPhoneme)
    return {
      score: 0,
      spokenPhomenes: "",
      targetPhomene: phonemeTarget,
      message: "no speech detected",
    };

  console.log("audio phoneme:", audioPhoneme);
  console.log("phoneme target:", phonemeTarget);

  const distance = levenshtein.get(audioPhoneme, phonemeTarget);
  const maxLength = Math.max(audioPhoneme.length, phonemeTarget.length);

  const score = maxLength === 0 ? 1.0 : Math.max(0, 1.0 - distance / maxLength);

  console.log("the score is:", score);

  return {
    score: score,
    spokenPhomenes: audioPhoneme,
    targetPhomene: phonemeTarget,
  };
}

module.exports = {
  scorePronunciation,
};
