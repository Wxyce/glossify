function toTokens(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (value == null) return [];

  return String(value)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

//token level levenshtein, so multi character phonemes (tʃ, aɪ, ɑu2) count as one edit
function tokenDistance(a, b) {
  const rows = a.length + 1;
  const cols = b.length + 1;

  let previous = new Array(cols);
  let current = new Array(cols);

  for (let column = 0; column < cols; column++) {
    previous[column] = column;
  }

  for (let row = 1; row < rows; row++) {
    current[0] = row;

    for (let column = 1; column < cols; column++) {
      const cost = a[row - 1] === b[column - 1] ? 0 : 1;

      current[column] = Math.min(
        previous[column] + 1,
        current[column - 1] + 1,
        previous[column - 1] + cost,
      );
    }

    [previous, current] = [current, previous];
  }

  return previous[cols - 1];
}

async function scorePronunciation(audioPhoneme, phonemeTarget) {
  const spoken = toTokens(audioPhoneme);
  const target = toTokens(phonemeTarget);

  if (!spoken.length) {
    return {
      score: 0,
      graded: true,
      matched: false,
      spokenPhonemes: "",
      targetPhoneme: target.join(" "),
      distance: target.length,
      message: "no speech detected",
    };
  }

  if (!target.length) {
    return {
      score: null,
      graded: false,
      matched: false,
      spokenPhonemes: spoken.join(" "),
      targetPhoneme: "",
      distance: null,
      message: "no target phonemes",
    };
  }

  const distance = tokenDistance(spoken, target);
  const maxLength = Math.max(spoken.length, target.length);
  const score = maxLength === 0 ? 1 : Math.max(0, 1 - distance / maxLength);

  return {
    score: Number(score.toFixed(3)),
    graded: true,
    matched: score >= 0.7,
    spokenPhonemes: spoken.join(" "),
    targetPhoneme: target.join(" "),
    distance,
  };
}

module.exports = {
  scorePronunciation,
  tokenDistance,
};
