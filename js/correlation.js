// The Emotions & Traits Correlation chart: a quadrilateral with one corner per
// axis. CSS rotates the canvas by 45 degrees, so its corners are the axes.

const SIDE = 122;
const VERTEX = 5;
const COLOR = '#D4411D';

const canvas = document.getElementById('canvasQuadrilateral');
const ctx = canvas.getContext('2d');

// Draw at the screen's pixel density so the lines stay sharp.
const ratio = window.devicePixelRatio || 1;
canvas.width = canvas.height = SIDE * ratio;
ctx.scale(ratio, ratio);

const CENTER = SIDE / 2;
const NEUTRAL = 6;

// Profile corners do not change during a session.
const PERSONALITY = [100, 50];
const CHARACTER = [110, 100];
const TRAITS = [40, 80];

/** The state corner moves out with the strongest emotion; neutral and attention do not count. */
export function drawCorrelation(stateScores) {
  const strongest = Math.max(...stateScores.slice(0, NEUTRAL));
  const state = CENTER * (1 - strongest / 100);
  const points = [[state, state], PERSONALITY, CHARACTER, TRAITS];

  ctx.clearRect(0, 0, SIDE, SIDE);
  ctx.strokeStyle = COLOR;
  ctx.fillStyle = COLOR;
  ctx.lineWidth = 2;

  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.stroke();

  for (const [x, y] of points) {
    ctx.fillRect(x - VERTEX / 2, y - VERTEX / 2, VERTEX, VERTEX);
  }
}
