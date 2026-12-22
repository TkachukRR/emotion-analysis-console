// What the sample session and the live conversation both draw: the transcript,
// the score panels and the state corner of the chart.

import { drawCorrelation } from './correlation.js';

const EMOTIONS = 8;

const chat = document.querySelector('.chat');

/** The middle value; with two sources their average, with one the source itself. */
function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  return sorted.length % 2
    ? sorted[Math.floor(middle)]
    : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

/** Each state emotion is the median of the sources that were there to judge. */
function stateScores({ facial, voice, text }) {
  const sources = [facial, voice, text].filter(Boolean);
  if (!sources.length) return null;
  return sources[0].map((_, i) => median(sources.map((source) => source[i])));
}

/** `null` means there is nothing to show: empty bars and a dash. */
function showScores(panel, scores) {
  const secondHighest = scores && [...scores].sort((a, b) => b - a)[1];
  document.querySelectorAll(`.indicators.${panel} .result`).forEach((row, i) => {
    row.classList.toggle('result--accent', Boolean(scores) && scores[i] >= secondHighest);
    row.querySelector('.progress').style.width = scores ? `${scores[i]}%` : '0';
    row.querySelector('.value').textContent = scores ? `${scores[i]}%` : '–';
  });
}

export function showPanels(scores) {
  const state = stateScores(scores);
  showScores('facial', scores.facial);
  showScores('voice', scores.voice);
  showScores('text', scores.text);
  showScores('state', state);
  showScores('therapist-state', scores.therapist);
  drawCorrelation(state ?? Array(EMOTIONS).fill(0));
}

export function clearPanels() {
  chat.replaceChildren();
  showPanels({ facial: null, voice: null, text: null, therapist: null });
}

export function addLine({ speaker, words }) {
  const phrase = document.createElement('li');
  phrase.className = 'phrase';
  const name = document.createElement('strong');
  name.className = 'speaker';
  name.textContent = `${speaker}:`;
  phrase.append(name, ` ${words}`);
  chat.append(phrase);
  chat.scrollTop = chat.scrollHeight;
}
