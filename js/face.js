// Scores the face in the camera's picture inside the browser, about once a
// second. The pictures never leave it. The library loads with the first use.

const LIBRARY = new URL('../vendor/face-api/', import.meta.url).href;
const INTERVAL = 1000;
const SMOOTHING = 0.5; // share of the previous score, so the bars do not jump
const LOST_AFTER = 2; // checks without a face before the panel empties

let loading = null;

async function load() {
  const faceapi = await import(`${LIBRARY}face-api.esm.js`);
  await faceapi.tf.setBackend('webgl').catch(() => faceapi.tf.setBackend('cpu'));
  await faceapi.tf.ready();
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(LIBRARY),
    faceapi.nets.faceLandmark68TinyNet.loadFromUri(LIBRARY),
    faceapi.nets.faceExpressionNet.loadFromUri(LIBRARY),
  ]);
  return faceapi;
}

const loadOnce = () => {
  loading ??= load().catch((error) => {
    loading = null; // the next session tries again
    throw error;
  });
  return loading;
};

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * How straight the face is turned to the camera, 0 to 1: the nose is halfway
 * between the edges of the jaw when it looks ahead.
 */
export function attention(points) {
  const nose = points[30];
  const left = distance(nose, points[0]);
  const right = distance(nose, points[16]);
  return Math.min(left, right) / Math.max(left, right);
}

/** In the order of the panels, 0 to 100. */
const toScores = (expressions, points) =>
  [
    expressions.happy,
    expressions.sad,
    expressions.surprised,
    expressions.angry,
    expressions.disgusted,
    expressions.fearful,
    expressions.neutral,
    attention(points),
  ].map((score) => score * 100);

/**
 * @param {HTMLVideoElement} video
 * @param {object} handlers
 * @param {(scores: number[] | null) => void} handlers.onScores null when no face is visible
 * @param {(error: Error) => void} handlers.onFailure faces cannot be scored in this browser
 * @returns {() => void} stops watching
 */
export function watchFace(video, { onScores, onFailure }) {
  let stopped = false;
  let timer = 0;
  let scores = null;
  let missed = 0;

  async function look(faceapi) {
    const face = await faceapi
      .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 320 }))
      .withFaceLandmarks(true)
      .withFaceExpressions();
    if (stopped) return;
    if (face) {
      const now = toScores(face.expressions, face.landmarks.positions);
      scores = scores
        ? now.map((score, i) => scores[i] * SMOOTHING + score * (1 - SMOOTHING))
        : now;
      missed = 0;
    } else if ((missed += 1) >= LOST_AFTER) {
      scores = null;
    }
    onScores(scores && scores.map(Math.round));
  }

  async function run(faceapi) {
    const start = performance.now();
    if (!stopped && !document.hidden && video.videoWidth) await look(faceapi);
    if (stopped) return;
    const pause = Math.max(200, INTERVAL - (performance.now() - start));
    timer = setTimeout(() => run(faceapi).catch(fail), pause);
  }

  function fail(error) {
    if (!stopped) onFailure(error);
  }

  loadOnce()
    .then((faceapi) => run(faceapi))
    .catch(fail);

  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
