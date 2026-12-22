// Live camera preview and microphone waveform. Both start only after a click,
// so the browser's permission prompt never appears without an explanation.

import { setText } from './i18n.js';

const video = document.getElementById('videoElement');
const canvas = document.getElementById('visualizer');
const startBox = document.getElementById('mediaStart');
const onButton = document.getElementById('mediaOn');
const offButton = document.getElementById('mediaOff');
const audioHint = document.getElementById('audioHint');
const videoStatus = document.getElementById('videoStatus');
const audioStatus = document.getElementById('audioStatus');

let streams = [];
let microphone = null;
let audioContext = null;
let frame = 0;
let attempt = 0;

async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    streams.push(stream);
    video.srcObject = stream;
    video.hidden = false;
    return true;
  } catch (err) {
    console.warn('Camera unavailable:', err);
    setText(
      videoStatus,
      'Camera unavailable. Allow camera access or connect a camera, then try again.',
    );
    return false;
  }
}

async function startMicrophone() {
  try {
    // Automatic gain makes weak noise as loud as a voice, so it would be sent to the AI.
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { autoGainControl: false } });
    streams.push(stream);
    microphone = stream;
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
    setText(
      audioStatus,
      'Microphone unavailable. Allow microphone access or connect a microphone, then try again.',
    );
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

const PICTURE_WIDTH = 384;

/** The microphone's stream while it is on, otherwise null. */
export const microphoneStream = () => microphone;

/** The camera's preview while it is on, otherwise null. */
export const cameraVideo = () => (video.hidden ? null : video);

/** Whether the camera, the microphone or both are on. */
export const mediaOn = () => streams.length > 0;

/** One small JPEG of the camera's current picture as a data URL, or null when it is off. */
export function takePicture() {
  if (video.hidden || !video.videoWidth) return null;
  const picture = document.createElement('canvas');
  picture.width = PICTURE_WIDTH;
  picture.height = Math.round((PICTURE_WIDTH * video.videoHeight) / video.videoWidth);
  picture.getContext('2d').drawImage(video, 0, 0, picture.width, picture.height);
  return picture.toDataURL('image/jpeg', 0.8);
}

async function turnOn() {
  const current = (attempt += 1);
  onButton.disabled = true;
  videoStatus.textContent = '';
  audioStatus.textContent = '';
  audioHint.hidden = false;

  const camera = await startCamera();
  const sound = await startMicrophone();
  onButton.disabled = false;
  // The page left this state while the browser was asking for permission.
  if (current !== attempt) return turnOffMedia();

  startBox.hidden = camera;
  offButton.hidden = !camera && !sound;
  // With only one device on, "Turn off" replaces the start button.
  onButton.hidden = sound;
  if (camera || sound) offButton.focus();
  document.dispatchEvent(new Event('mediachange'));
}

export function turnOffMedia() {
  attempt += 1;
  if (!streams.length) return;
  const hadFocus = document.activeElement === offButton;
  cancelAnimationFrame(frame);
  for (const stream of streams) stream.getTracks().forEach((track) => track.stop());
  streams = [];
  microphone = null;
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
  if (hadFocus) onButton.focus();
  document.dispatchEvent(new Event('mediachange'));
}

onButton.addEventListener('click', turnOn);
offButton.addEventListener('click', turnOffMedia);
