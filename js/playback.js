// Plays the sample session: the conversation goes line by line and the panels
// follow it. It starts by itself unless the visitor prefers reduced motion;
// until then the page shows the end of the session, which is what index.html holds.

import { LINES, START } from './sample-session.js';
import { drawCorrelation } from './correlation.js';

const chat = document.querySelector('.chat');
const playButton = document.getElementById('sessionPlay');
const restartButton = document.getElementById('sessionRestart');
const progress = document.getElementById('sessionProgress');

let next = LINES.length;
let timer = 0;

/** The middle value of the three sources. */
const median = (values) => [...values].sort((a, b) => a - b)[1];

const stateScores = ({ facial, voice, text }) =>
  facial.map((score, i) => median([score, voice[i], text[i]]));

function showScores(panel, scores) {
  const secondHighest = [...scores].sort((a, b) => b - a)[1];
  document.querySelectorAll(`.indicators.${panel} .result`).forEach((row, i) => {
    row.classList.toggle('result--accent', scores[i] >= secondHighest);
    row.querySelector('.progress').style.width = `${scores[i]}%`;
    row.querySelector('.value').textContent = `${scores[i]}%`;
  });
}

function showPanels(scores) {
  const state = stateScores(scores);
  showScores('facial', scores.facial);
  showScores('voice', scores.voice);
  showScores('text', scores.text);
  showScores('state', state);
  showScores('therapist-state', scores.therapist);
  drawCorrelation(state);
}

function addLine({ speaker, words }) {
  const phrase = document.createElement('li');
  phrase.className = 'phrase';
  const name = document.createElement('strong');
  name.className = 'speaker';
  name.textContent = `${speaker}:`;
  phrase.append(name, ` ${words}`);
  chat.append(phrase);
  chat.scrollTop = chat.scrollHeight;
}

function showControls() {
  const finished = next === LINES.length;
  playButton.textContent = timer ? 'Pause' : finished ? 'Play sample session' : 'Continue';
  restartButton.hidden = finished;
  progress.textContent = `Line ${next} of ${LINES.length}`;
}

/** Long lines stay longer: about reading speed, between 3 and 7 seconds. */
const readingTime = ({ words }) => Math.min(7000, Math.max(3000, words.length * 45));

function step() {
  const line = LINES[next];
  addLine(line);
  if (line.facial) showPanels(line);
  next += 1;
  timer = next < LINES.length ? setTimeout(step, readingTime(line)) : 0;
  showControls();
}

function pause() {
  clearTimeout(timer);
  timer = 0;
  showControls();
}

function restart() {
  clearTimeout(timer);
  next = 0;
  chat.replaceChildren();
  showPanels(START);
  timer = setTimeout(step, 1200);
  showControls();
}

playButton.addEventListener('click', () => {
  if (timer) pause();
  else if (next === LINES.length) restart();
  else step();
});
restartButton.addEventListener('click', () => {
  restart();
  playButton.focus();
});

if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  showPanels(LINES.at(-1));
  showControls();
} else {
  restart();
}
