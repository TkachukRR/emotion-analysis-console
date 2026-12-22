// Draws the microphone's sound as a line while it is on.

const COLOR = '#3C3E4B';

const canvas = document.getElementById('visualizer');

/**
 * @param {MediaStream} stream
 * @returns {() => void} stops and hides the waveform
 */
export function showWaveform(stream) {
  const audio = new AudioContext();
  const analyser = audio.createAnalyser();
  analyser.fftSize = 2048;
  audio.createMediaStreamSource(stream).connect(analyser);

  const ctx = canvas.getContext('2d');
  const samples = new Uint8Array(analyser.fftSize);
  const ratio = window.devicePixelRatio || 1;
  let frame = 0;

  function draw() {
    frame = requestAnimationFrame(draw);
    analyser.getByteTimeDomainData(samples);

    // The box changes size with the layout; setting the size also clears it.
    const width = (canvas.width = canvas.clientWidth * ratio);
    const height = (canvas.height = canvas.clientHeight * ratio);

    ctx.lineWidth = 2 * ratio;
    ctx.strokeStyle = COLOR;
    ctx.beginPath();
    samples.forEach((sample, i) => {
      ctx.lineTo((i / (samples.length - 1)) * width, (sample / 255) * height);
    });
    ctx.stroke();
  }

  canvas.hidden = false;
  draw();
  return () => {
    cancelAnimationFrame(frame);
    audio.close();
    canvas.hidden = true;
  };
}
