import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { LINES } from '../js/sample-session.js';
import { highlighted, stateScores } from '../js/scores.js';

test('a state emotion is the median of the sources that were there', () => {
  assert.deepEqual(stateScores({ facial: [10, 5], voice: [30, 7], text: [20, 90] }), [20, 7]);
  assert.deepEqual(stateScores({ facial: [10, 5], voice: null, text: [21, 9] }), [16, 7]);
  assert.deepEqual(stateScores({ facial: null, voice: null, text: [21, 9] }), [21, 9]);
  assert.equal(stateScores({ facial: null, voice: null, text: null }), null);
});

test('the two highest scores are highlighted, equal ones together', () => {
  assert.deepEqual(highlighted([5, 40, 30, 2]), [false, true, true, false]);
  assert.deepEqual(highlighted([5, 40, 30, 30]), [false, true, true, true]);
});

// index.html is what visitors see before the scripts run and without them.
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const trim = (text) => text.replace(/\s+/g, ' ').trim();

function panelRows(panel) {
  const [, list] = html.match(new RegExp(`class="section indicators ${panel}">(.*?)</ul>`, 's'));
  return [...list.matchAll(/<li class="(.*?)">(.*?)<\/li>/gs)].map(([, classes, row]) => ({
    accent: classes.includes('result--accent'),
    width: Number(row.match(/width: (\d+)%/)[1]),
    value: Number(row.match(/class="value">(\d+)%/)[1]),
  }));
}

test('index.html holds the transcript of the sample session', () => {
  const [, chat] = html.match(/<ul class="chat".*?>(.*?)<\/ul>/s);
  const lines = [...chat.matchAll(/<strong class="speaker">(.*?):<\/strong>(.*?)<\/li>/gs)];
  assert.deepEqual(
    lines.map(([, speaker, words]) => ({ speaker, words: trim(words) })),
    LINES.map(({ speaker, words }) => ({ speaker, words })),
  );
});

test('index.html holds the last scores of the sample session', () => {
  const last = LINES.at(-1);
  const panels = {
    facial: last.facial,
    voice: last.voice,
    text: last.text,
    state: stateScores(last),
    'therapist-state': last.therapist,
  };
  for (const [panel, scores] of Object.entries(panels)) {
    const accents = highlighted(scores);
    assert.deepEqual(
      panelRows(panel),
      scores.map((score, i) => ({ accent: accents[i], width: score, value: score })),
      panel,
    );
  }
});
