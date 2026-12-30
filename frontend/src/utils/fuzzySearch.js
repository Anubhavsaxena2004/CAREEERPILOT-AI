/**
 * Zero-dependency fuzzy search utilities using Optimal String Alignment
 * (Damerau-Levenshtein distance) and stem matching for typo-tolerant job search.
 */

export function damerauLevenshtein(a, b) {
  const s = a || '';
  const t = b || '';
  const n = s.length;
  const m = t.length;
  if (n === 0) return m;
  if (m === 0) return n;

  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i += 1) dp[i][0] = i;
  for (let j = 0; j <= m; j += 1) dp[0][j] = j;

  for (let i = 1; i <= n; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1, // deletion
        dp[i][j - 1] + 1, // insertion
        dp[i - 1][j - 1] + cost // substitution
      );
      if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + cost); // transposition
      }
      dp[i][j] = val;
    }
  }
  return dp[n][m];
}

function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function maxEditsForLength(len) {
  if (len <= 2) return 0;
  if (len <= 5) return 1;
  return 2;
}

/**
 * Return a score in [0, 1] for how well `token` matches a single `word`, or 0 if no match.
 */
function scoreWordMatch(token, word) {
  if (!token || !word) return 0;
  if (word === token) return 1;
  if (word.includes(token)) return 0.92;

  const maxEdits = maxEditsForLength(token.length);
  if (maxEdits === 0) return 0;

  // Full word Damerau-Levenshtein (catches insertions, deletions, swaps like "pythn", "raect")
  if (Math.abs(word.length - token.length) <= maxEdits) {
    const dist = damerauLevenshtein(token, word);
    if (dist <= maxEdits) {
      return Math.max(0.55, 1 - dist / Math.max(token.length, word.length));
    }
  }

  // Stem/prefix fuzzy check for longer words & inflections (e.g. "devlopment" -> "developer")
  if (token.length >= 6 && word.length >= 6 && token[0] === word[0]) {
    const tokenStem = token.slice(0, 6);
    const wordStem = word.slice(0, Math.min(word.length, 7));
    const stemDist = damerauLevenshtein(tokenStem, wordStem);
    if (stemDist <= 1) {
      return 0.7;
    }
    const wordPrefix = word.slice(0, 6);
    if (damerauLevenshtein(tokenStem, wordPrefix) <= 1) {
      return 0.7;
    }
  }

  return 0;
}

/**
 * Compute fuzzy relevance score in [0, 1] for `queryText` against `haystack`.
 * Returns 0 when query tokens do not sufficiently match.
 */
export function fuzzyScoreText(haystack, queryText) {
  const normQuery = normalizeText(queryText);
  if (!normQuery) return 1;

  const normHay = normalizeText(haystack);
  if (!normHay) return 0;
  if (normHay.includes(normQuery)) return 1;

  const tokens = normQuery.split(' ').filter((t) => t.length >= 2);
  if (tokens.length === 0) {
    return normHay.includes(normQuery) ? 1 : 0;
  }

  const hayWords = Array.from(new Set(normHay.split(' ').filter(Boolean)));
  let totalScore = 0;

  for (const token of tokens) {
    let bestTokenScore = 0;
    for (const word of hayWords) {
      const s = scoreWordMatch(token, word);
      if (s > bestTokenScore) bestTokenScore = s;
      if (bestTokenScore === 1) break;
    }
    if (bestTokenScore === 0) {
      return 0;
    }
    totalScore += bestTokenScore;
  }

  return totalScore / tokens.length;
}

export function fuzzyMatchesQuery(haystack, queryText) {
  return fuzzyScoreText(haystack, queryText) > 0;
}
