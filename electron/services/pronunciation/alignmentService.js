//forced-alignment based pronunciation scoring.
//
//comparing hard-decoded phoneme strings to the g2p target fails on near misses:
//the model may hear oː where espeak says oʊ, ɔ where espeak says ɔː, or ɚ where
//espeak says ɜː. Those are accent/inventory differences, not pronunciation
//errors. instead we align the target against the model's frame posteriors and
//measure how much probability mass the target (or an equivalent variant) gets.

//languages where vowel length is not phonemic, so ɔː and ɔ can be treated as
//the same sound while scoring
const LENGTH_LANGS = new Set(["en", "es", "fr"]);

const BLANK = 0;

//a phoneme is considered present when its gop reaches this
const PHONEME_PASS = 0.15;

//mean gop needed to accept the whole word. calibrated so accent variants of a
//correct word (0.54+) pass while unrelated words mostly fail
const DEFAULT_THRESHOLD = 0.45;

function frameProbs(logits) {
  const T = logits.dims[1];
  const V = logits.dims[2];
  const probs = new Array(T);

  for (let t = 0; t < T; t++) {
    const start = t * V;
    let max = -Infinity;

    for (let v = 0; v < V; v++) {
      const x = logits.data[start + v];
      if (x > max) max = x;
    }

    let sum = 0;
    const p = new Float32Array(V);

    for (let v = 0; v < V; v++) {
      const e = Math.exp(logits.data[start + v] - max);
      p[v] = e;
      sum += e;
    }

    for (let v = 0; v < V; v++) p[v] /= sum;

    probs[t] = p;
  }

  return probs;
}

//each target phoneme becomes a group of ids that are acceptable for that slot
function buildGroups(tokens, lang, vocab) {
  return tokens.map((token) => {
    const variants = new Set([token]);

    if (LENGTH_LANGS.has(lang)) {
      const stripped = token.replace(/ː/g, "");

      if (stripped && stripped !== token && vocab[stripped] != null) {
        variants.add(stripped);
      }
    }

    return [...variants].map((variant) => vocab[variant]).filter((id) => id != null);
  });
}

//ctc viterbi alignment of the target groups against the frame posteriors.
//a slot can emit any of its equivalent tokens, so a length mismatch cannot
//starve the slot during alignment
function align(probs, groups) {
  const T = probs.length;
  const N = groups.length;
  const S = 2 * N + 1;

  if (!T || !N) return null;

  const tokenState = new Uint8Array(S);
  const groupAt = new Int32Array(S).fill(-1);

  for (let i = 0; i < N; i++) {
    tokenState[2 * i + 1] = 1;
    groupAt[2 * i + 1] = i;
  }

  const groupKey = groups.map((group) =>
    group
      .slice()
      .sort((a, b) => a - b)
      .join(","),
  );

  const emission = (t, s) => {
    if (!tokenState[s]) return Math.log(probs[t][BLANK] + 1e-12);

    let mass = 0;
    for (const id of groups[groupAt[s]]) mass += probs[t][id];

    return Math.log(mass + 1e-12);
  };

  const NEG = -1e30;
  const dp = new Float64Array(T * S).fill(NEG);
  const back = new Int32Array(T * S).fill(-1);

  dp[0] = emission(0, 0);
  if (S > 1) dp[1] = emission(0, 1);

  for (let t = 1; t < T; t++) {
    for (let s = 0; s < S; s++) {
      let best = NEG;
      let bp = -1;

      const stay = dp[(t - 1) * S + s];
      if (stay > best) {
        best = stay;
        bp = s;
      }

      if (s - 1 >= 0) {
        const prev = dp[(t - 1) * S + (s - 1)];
        if (prev > best) {
          best = prev;
          bp = s - 1;
        }
      }

      if (s - 2 >= 0 && tokenState[s]) {
        const prevGroup = tokenState[s - 2] ? groupAt[s - 2] : -1;
        const curGroup = groupAt[s];
        const canSkip =
          prevGroup === -1 || groupKey[prevGroup] !== groupKey[curGroup];

        if (canSkip) {
          const prev = dp[(t - 1) * S + (s - 2)];
          if (prev > best) {
            best = prev;
            bp = s - 2;
          }
        }
      }

      if (bp >= 0) {
        dp[t * S + s] = best + emission(t, s);
        back[t * S + s] = bp;
      }
    }
  }

  let endState = S - 1;
  if (S >= 2 && dp[(T - 1) * S + (S - 2)] > dp[(T - 1) * S + (S - 1)]) {
    endState = S - 2;
  }

  if (dp[(T - 1) * S + endState] <= NEG / 2) return null;

  const path = new Int32Array(T);
  let state = endState;

  for (let t = T - 1; t >= 0; t--) {
    path[t] = state;
    state = back[t * S + state];
  }

  return { path, tokenState, groupAt };
}

//gop per slot = average over its aligned frames of
//(mass of the slot's variants) / (best phoneme at that frame)
function scoreAlignment(probs, groups, alignment) {
  const N = groups.length;
  const sums = new Float64Array(N);
  const counts = new Int32Array(N);
  const { path, tokenState, groupAt } = alignment;

  for (let t = 0; t < path.length; t++) {
    const s = path[t];
    if (!tokenState[s]) continue;

    const i = groupAt[s];
    const frame = probs[t];
    let pmax = 0;

    for (let v = 0; v < frame.length; v++) {
      if (frame[v] > pmax) pmax = frame[v];
    }

    let mass = 0;
    for (const id of groups[i]) mass += frame[id];

    sums[i] += mass / (pmax + 1e-12);
    counts[i]++;
  }

  const perPhoneme = [];
  let total = 0;
  let passed = 0;

  for (let i = 0; i < N; i++) {
    const gop = Math.min(1, counts[i] ? sums[i] / counts[i] : 0);
    perPhoneme.push(Number(gop.toFixed(3)));
    total += gop;
    if (gop >= PHONEME_PASS) passed++;
  }

  const mean = N ? total / N : 0;

  return {
    score: Number(Math.min(1, mean).toFixed(3)),
    fraction: N ? passed / N : 0,
    perPhoneme,
  };
}

function scorePronunciation(logits, targetTokens, lang, vocab, options = {}) {
  const tokens = Array.isArray(targetTokens) ? targetTokens.filter(Boolean) : [];

  if (!tokens.length) {
    return { score: null, graded: false, matched: false, perPhoneme: [] };
  }

  const groups = buildGroups(tokens, lang, vocab);

  if (groups.some((group) => !group.length)) {
    return {
      score: null,
      graded: false,
      matched: false,
      perPhoneme: [],
      message: "target contains phonemes outside the model vocabulary",
    };
  }

  const probs = frameProbs(logits);
  const alignment = align(probs, groups);

  if (!alignment) {
    return {
      score: null,
      graded: false,
      matched: false,
      perPhoneme: [],
      message: "could not align the target to the audio",
    };
  }

  const result = scoreAlignment(probs, groups, alignment);
  const threshold = options.threshold ?? DEFAULT_THRESHOLD;

  return {
    ...result,
    graded: true,
    matched: result.score >= threshold,
    threshold,
  };
}

module.exports = {
  DEFAULT_THRESHOLD,
  PHONEME_PASS,
  frameProbs,
  buildGroups,
  align,
  scoreAlignment,
  scorePronunciation,
};
