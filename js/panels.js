// What the sample session and the live conversation both draw: the transcript,
// the score panels and the state corner of the chart.

import { drawCorrelation } from './correlation.js';
import { setText } from './i18n.js';
import { FADE, fadeKeyframes, reducedMotion, VISIBLE_CHANGE } from './motion.js';
import { highlighted, stateScores } from './scores.js';

const EMOTIONS = 8;

const chat = document.querySelector('.chat');

const bars = new WeakMap(); // row → { score, previous, mark }

function markOf(row) {
  const mark = document.createElement('div');
  mark.className = 'previous';
  row.querySelector('.scale').append(mark);
  return mark;
}

/**
 * Shows for a few seconds what changed: the part the bar lost stays as a pale
 * tail, the part it gained is lighter, behind a white line. A score that moves on
 * meanwhile, like the face's every second, is still compared with the first one.
 */
function showChange(row, score) {
  const bar = bars.get(row) ?? { score: null, previous: null, mark: markOf(row) };
  bars.set(row, bar);
  const { mark } = bar;
  const last = bar.score;
  bar.score = score;
  if (score === null || last === null)
    return mark.getAnimations().forEach((animation) => animation.cancel());

  if (!mark.getAnimations().length) {
    if (Math.abs(score - last) < VISIBLE_CHANGE || reducedMotion()) return;
    bar.previous = last;
    mark.animate(fadeKeyframes, FADE);
  }
  mark.classList.toggle('previous--gained', score > bar.previous);
  mark.style.left = `${Math.min(score, bar.previous)}%`;
  mark.style.width = `${Math.abs(score - bar.previous)}%`;
}

/** `null` means there is nothing to show: empty bars and a dash. */
function showScores(panel, scores) {
  const accents = scores ? highlighted(scores) : [];
  document.querySelectorAll(`.indicators.${panel} .result`).forEach((row, i) => {
    showChange(row, scores && scores[i]);
    row.classList.toggle('result--accent', Boolean(accents[i]));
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

/** @param line `live` marks words that were really said: they are never translated */
export function addLine({ speaker, words, live = false }) {
  const phrase = document.createElement('li');
  phrase.className = 'phrase';
  const name = document.createElement('strong');
  name.className = 'speaker';
  setText(name, `${speaker}:`);
  const said = document.createElement('span');
  if (live) {
    said.translate = false;
    said.textContent = words;
  } else {
    setText(said, words);
  }
  phrase.append(name, ' ', said);
  chat.append(phrase);
  chat.scrollTop = chat.scrollHeight;
}
