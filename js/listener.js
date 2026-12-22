// Listens to the microphone during a live session and hands over one phrase at
// a time, after the speaker pauses.

import { loudness, SpeechDetector } from './speech-detector.js';
import { toWav } from './wav.js';

const FRAME = 0.032; // seconds
const LEAD_IN = 0.4; // kept from before the phrase was noticed, so its first sound is not cut

function join(frames) {
  const samples = new Float32Array(frames.reduce((length, frame) => length + frame.length, 0));
  let offset = 0;
  for (const frame of frames) {
    samples.set(frame, offset);
    offset += frame.length;
  }
  return samples;
}

/**
 * @param {MediaStream} stream
 * @param {{ onSpeaking: (speaking: boolean) => void, onPhrase: (wav: Promise<string>) => void }} handlers
 * @returns {Promise<() => void>} stops listening; a phrase in progress is thrown away
 */
export async function listen(stream, { onSpeaking, onPhrase }) {
  const context = new AudioContext();
  await context.audioWorklet.addModule(new URL('./capture-worklet.js', import.meta.url));
  const capture = new AudioWorkletNode(context, 'capture', { numberOfOutputs: 0 });

  const frameLength = Math.round(FRAME * context.sampleRate);
  const leadIn = Math.ceil(LEAD_IN / FRAME);
  const newDetector = () => new SpeechDetector(frameLength / context.sampleRate);
  let detector = newDetector();
  let blocks = [];
  let blocksLength = 0;
  let frames = [];
  let speaking = false;

  function hear(frame) {
    frames.push(frame);
    const event = detector.hear(loudness(frame));
    if (event === 'start') {
      speaking = true;
      onSpeaking(true);
    } else if (event) {
      const phrase = frames;
      frames = [];
      speaking = false;
      onSpeaking(false);
      if (event === 'end') onPhrase(toWav(join(phrase), context.sampleRate));
    }
    if (!speaking) frames = frames.slice(-leadIn);
  }

  capture.port.onmessage = ({ data }) => {
    // Nothing is analysed while the visitor looks at another tab.
    if (document.hidden) {
      if (speaking) onSpeaking(false);
      speaking = false;
      frames = [];
      detector = newDetector();
      return;
    }
    blocks.push(data);
    blocksLength += data.length;
    if (blocksLength < frameLength) return;
    hear(join(blocks));
    blocks = [];
    blocksLength = 0;
  };
  context.createMediaStreamSource(stream).connect(capture);

  return () => {
    capture.port.onmessage = null;
    context.close();
  };
}
