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

/** Points in order: state emotions, personality, character, trait emotions. */
function drawCorrelation(points) {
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

drawCorrelation([[30, 30], [100, 50], [110, 100], [40, 80]]);
