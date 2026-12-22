// The Emotions & Traits Correlation chart: a quadrilateral with one corner per
// axis. CSS rotates the canvas by 45 degrees, so its corners are the axes.
// Each corner moves out from the centre with the strongest score of its panel.

import { FADE, previousOpacity, reducedMotion, VISIBLE_CHANGE } from './motion.js';

const SIDE = 122;
const VERTEX = 5;
const COLOR = '#D4411D';
const PREVIOUS_OPACITY = 0.45;
const MOVE = 800; // ms, like the bars

const canvas = document.getElementById('canvasQuadrilateral');
const ctx = canvas.getContext('2d');

// Draw at the screen's pixel density so the lines stay sharp.
const ratio = window.devicePixelRatio || 1;
canvas.width = canvas.height = SIDE * ratio;
ctx.scale(ratio, ratio);

const CENTER = SIDE / 2;
const NEUTRAL = 6;

// The sample panels do not change during a session. Personality and traits
// have the strongest score of their lists; Character has no scores at all.
const PERSONALITY = 85;
const TRAITS = 85;
const CHARACTER = 72;

const corner = (right, down, score) => [
  CENTER + (right * CENTER * score) / 100,
  CENTER + (down * CENTER * score) / 100,
];

const shape = (state) => [
  corner(-1, -1, state),
  corner(1, -1, PERSONALITY),
  corner(1, 1, CHARACTER),
  corner(-1, 1, TRAITS),
];

let target = 0;
let shown = 0; // where the state corner is now, on its way to the target
let start = 0;
let startedAt = 0;
let previous = null; // { score, since }
let frame = 0;

function drawShape(state, opacity) {
  const points = shape(state);
  ctx.globalAlpha = opacity;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.stroke();
  for (const [x, y] of points) ctx.fillRect(x - VERTEX / 2, y - VERTEX / 2, VERTEX, VERTEX);
}

function draw(now) {
  const progress = Math.min(1, Math.max(0, (now - startedAt) / MOVE));
  shown = start + (target - start) * (1 - (1 - progress) ** 3);
  if (previous && now - previous.since >= FADE) previous = null;

  ctx.clearRect(0, 0, SIDE, SIDE);
  ctx.strokeStyle = COLOR;
  ctx.fillStyle = COLOR;
  ctx.lineWidth = 2;
  if (previous) drawShape(previous.score, PREVIOUS_OPACITY * previousOpacity(now - previous.since));
  drawShape(shown, 1);

  frame = progress < 1 || previous ? requestAnimationFrame(draw) : 0;
}

/** The state corner follows the strongest emotion; neutral and attention do not count. */
export function drawCorrelation(stateScores) {
  const strongest = Math.max(...stateScores.slice(0, NEUTRAL));
  if (strongest === target && startedAt) return;
  const now = performance.now();
  if (!startedAt || reducedMotion()) {
    start = strongest;
  } else {
    start = shown;
    if (!previous && Math.abs(strongest - target) >= VISIBLE_CHANGE)
      previous = { score: target, since: now };
  }
  target = strongest;
  startedAt = now;
  cancelAnimationFrame(frame);
  draw(now);
}
