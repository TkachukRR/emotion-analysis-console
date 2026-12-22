// Live camera preview and microphone waveform. Both start only after a click,
// so the browser's permission prompt never appears without an explanation.

const video = document.getElementById('videoElement');
const canvas = document.getElementById('visualizer');
const startBox = document.getElementById('mediaStart');
const onButton = document.getElementById('mediaOn');
const offButton = document.getElementById('mediaOff');
const audioHint = document.getElementById('audioHint');
const videoStatus = document.getElementById('videoStatus');
const audioStatus = document.getElementById('audioStatus');

let streams = [];
let audioContext = null;
let frame = 0;

async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    streams.push(stream);
    video.srcObject = stream;
    video.hidden = false;
    return true;
  } catch (err) {
    console.warn('Camera unavailable:', err);
    videoStatus.textContent =
      'Camera unavailable. Allow camera access or connect a camera, then try again.';
    return false;
  }
}

async function startMicrophone() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    streams.push(stream);
    audioContext = new AudioContext();
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    audioContext.createMediaStreamSource(stream).connect(analyser);
    canvas.hidden = false;
    audioHint.hidden = true;
    drawWaveform(analyser);
    return true;
  } catch (err) {
    console.warn('Microphone unavailable:', err);
    audioHint.hidden = true;
    audioStatus.textContent =
      'Microphone unavailable. Allow microphone access or connect a microphone, then try again.';
    return false;
  }
}

function drawWaveform(analyser) {
  const ctx = canvas.getContext('2d');
  const samples = new Uint8Array(analyser.fftSize);
  const ratio = window.devicePixelRatio || 1;

  function draw() {
    frame = requestAnimationFrame(draw);
    analyser.getByteTimeDomainData(samples);

    // The box changes size with the layout; setting the size also clears it.
    const width = (canvas.width = canvas.clientWidth * ratio);
    const height = (canvas.height = canvas.clientHeight * ratio);

    ctx.lineWidth = 2 * ratio;
    ctx.strokeStyle = '#3C3E4B';
    ctx.beginPath();
    samples.forEach((sample, i) => {
      ctx.lineTo((i / (samples.length - 1)) * width, (sample / 255) * height);
    });
    ctx.stroke();
  }

  draw();
}

async function turnOn() {
  onButton.disabled = true;
  videoStatus.textContent = '';
  audioStatus.textContent = '';
  audioHint.hidden = false;

  const camera = await startCamera();
  const microphone = await startMicrophone();

  onButton.disabled = false;
  startBox.hidden = camera;
  offButton.hidden = !camera && !microphone;
  // With only one device on, "Turn off" replaces the start button.
  onButton.hidden = microphone;
  if (camera || microphone) offButton.focus();
}

function turnOff() {
  cancelAnimationFrame(frame);
  for (const stream of streams) stream.getTracks().forEach((track) => track.stop());
  streams = [];
  audioContext?.close();
  audioContext = null;

  video.srcObject = null;
  video.hidden = true;
  canvas.hidden = true;
  audioHint.hidden = false;
  videoStatus.textContent = '';
  audioStatus.textContent = '';
  startBox.hidden = false;
  onButton.hidden = false;
  offButton.hidden = true;
  onButton.focus();
}

onButton.addEventListener('click', turnOn);
offButton.addEventListener('click', turnOff);
