// Records a short answer and turns it into 16 kHz mono WAV, the format the
// models read. Browsers record WebM or MP4, so the sound is decoded first.

const SAMPLE_RATE = 16000;
const HEADER = 44;

export const MAX_SECONDS = 10;

function encodeWav(samples) {
  const view = new DataView(new ArrayBuffer(HEADER + samples.length * 2));
  const text = (offset, value) => [...value].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, HEADER - 8 + samples.length * 2, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); // size of the format block
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true); // bytes per second
  view.setUint16(32, 2, true); // bytes per sample
  view.setUint16(34, 16, true); // bits per sample
  text(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, i) => {
    view.setInt16(HEADER + i * 2, Math.max(-1, Math.min(1, sample)) * 0x7fff, true);
  });
  return new Blob([view], { type: 'audio/wav' });
}

async function toWav(recording) {
  const context = new AudioContext();
  try {
    const sound = await context.decodeAudioData(await recording.arrayBuffer());
    const seconds = Math.min(sound.duration, MAX_SECONDS);
    const mono = new OfflineAudioContext(1, Math.ceil(seconds * SAMPLE_RATE), SAMPLE_RATE);
    const source = mono.createBufferSource();
    source.buffer = sound;
    source.connect(mono.destination);
    source.start();
    return encodeWav((await mono.startRendering()).getChannelData(0));
  } finally {
    context.close();
  }
}

const toDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/** Starts recording. `finished` gives a WAV data URL after stop() or MAX_SECONDS. */
export function record(stream) {
  const recorder = new MediaRecorder(stream);
  const parts = [];
  recorder.addEventListener('dataavailable', ({ data }) => parts.push(data));
  const stopped = new Promise((resolve, reject) => {
    recorder.addEventListener('stop', resolve);
    recorder.addEventListener('error', () => reject(new Error('Recording failed')));
  });
  const stop = () => recorder.state === 'recording' && recorder.stop();
  const limit = setTimeout(stop, MAX_SECONDS * 1000);
  recorder.start();

  const finished = stopped
    .finally(() => clearTimeout(limit))
    .then(() => toWav(new Blob(parts, { type: recorder.mimeType })))
    .then(toDataUrl);
  return { stop, finished };
}
