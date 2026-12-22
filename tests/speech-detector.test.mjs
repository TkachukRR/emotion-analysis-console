import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loudness, SpeechDetector } from '../js/speech-detector.js';

const FRAME = 0.032;

/** Plays [level in dB, seconds] pairs and lists what the detector reported, with the time. */
function play(...parts) {
  const detector = new SpeechDetector(FRAME);
  const events = [];
  let time = 0;
  for (const [level, seconds] of parts) {
    for (let t = 0; t < seconds; t += FRAME, time += FRAME) {
      // Real sound is never flat.
      const event = detector.hear(level + Math.sin(time * 40) * 2);
      if (event) events.push([event, time]);
    }
  }
  return events;
}
const names = (events) => events.map(([event]) => event);

/** Speech: short syllables with quieter gaps. */
const speech = (level, seconds, gap = level - 25) =>
  Array.from({ length: Math.round(seconds / 0.3) }, () => [
    [level, 0.22],
    [gap, 0.08],
  ]).flat();

test('silence and weak noise are never a phrase', () => {
  assert.deepEqual(play([-100, 20]), []);
  assert.deepEqual(play([-55, 20]), []);
  assert.deepEqual(play([-70, 3], [-52, 5], [-70, 3]), []);
});

test('a phrase ends one second after the last word', () => {
  const events = play([-60, 2], ...speech(-25, 3), [-60, 3]);
  assert.deepEqual(names(events), ['start', 'end']);
  assert.ok(events[0][1] < 2.4);
  assert.ok(events[1][1] > 5.8 && events[1][1] < 6.4, `ended at ${events[1][1]}`);
});

test('a short pause between words does not split the phrase', () => {
  assert.deepEqual(
    names(play([-60, 1], ...speech(-25, 1), [-60, 0.6], ...speech(-25, 1), [-60, 2])),
    ['start', 'end'],
  );
});

test('steady loud noise, like a fan, becomes part of the room', () => {
  const events = play([-60, 3], [-35, 20], ...speech(-15, 2, -35), [-35, 3]);
  assert.deepEqual(names(events.filter(([, time]) => time > 15)), ['start', 'end']);
});

test('a knock is dropped', () => {
  assert.ok(!names(play([-60, 2], [-15, 0.2], [-60, 3])).includes('end'));
});

test('a long speech is cut at ten seconds and goes on', () => {
  const events = names(play([-60, 1], ...speech(-25, 15), [-60, 2]));
  assert.deepEqual(events, ['start', 'end', 'start', 'end']);
});

test('loudness is in dB of full scale', () => {
  assert.equal(loudness(new Float32Array(10)), -100);
  assert.equal(Math.round(loudness(new Float32Array(10).fill(0.1))), -20);
});
