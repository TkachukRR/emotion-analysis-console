// What is calculated from the scores before they are drawn. No DOM here.

/** The middle value; with two sources their average, with one the source itself. */
function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  return sorted.length % 2
    ? sorted[Math.floor(middle)]
    : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

/** Each state emotion is the median of the sources that were there to judge. */
export function stateScores({ facial, voice, text }) {
  const sources = [facial, voice, text].filter(Boolean);
  if (!sources.length) return null;
  return sources[0].map((_, i) => median(sources.map((source) => source[i])));
}

/** Which scores a panel highlights: the two highest, more if they are equal. */
export function highlighted(scores) {
  const secondHighest = [...scores].sort((a, b) => b - a)[1];
  return scores.map((score) => score >= secondHighest);
}
