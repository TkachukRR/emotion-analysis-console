// Plays the sample session: the conversation goes line by line and the panels
// follow it. It starts only from the "Run demo" button.

import { setText } from './i18n.js';
import { LINES, START } from './sample-session.js';
import { addLine, showPanels } from './panels.js';

const chat = document.querySelector('.chat');
const playButton = document.getElementById('sessionPlay');
const restartButton = document.getElementById('sessionRestart');
const progress = document.getElementById('sessionProgress');

let next = LINES.length;
let timer = 0;

function showControls() {
  const finished = next === LINES.length;
  setText(playButton, timer ? 'Pause' : finished ? 'Run demo' : 'Continue');
  restartButton.hidden = finished;
  progress.hidden = false;
  setText(progress, 'Line {line} of {total}', { line: next, total: LINES.length });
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

/** Plays the session from the beginning. */
export function startDemo() {
  clearTimeout(timer);
  next = 0;
  chat.replaceChildren();
  showPanels(START);
  timer = setTimeout(step, 1200);
  showControls();
}

/** The end of the session with its scores: what index.html holds without JavaScript. */
export function showLastStep() {
  clearTimeout(timer);
  timer = 0;
  next = LINES.length;
  chat.replaceChildren();
  LINES.forEach((line) => addLine(line));
  showPanels(LINES.at(-1));
  showControls();
}

/** Stops the session and leaves only the button that starts it. */
export function leaveDemo() {
  clearTimeout(timer);
  timer = 0;
  next = LINES.length;
  showControls();
  progress.hidden = true;
}

/** @param {() => void} onStart called before the session starts from the beginning */
export function setUpDemo(onStart) {
  playButton.addEventListener('click', () => {
    if (timer) return pause();
    if (next < LINES.length) return step();
    onStart();
    startDemo();
  });
  restartButton.addEventListener('click', () => {
    startDemo();
    playButton.focus();
  });
}
