import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { pl } from '../js/i18n/pl.js';
import { uk } from '../js/i18n/uk.js';
import { LINES } from '../js/sample-session.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const normalize = (text) => text.replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();

const SAME_EVERYWHERE = /^([\d%\s]+|\((SE|TE|PP|CH)\)|HelenAI:|ENFJ-A|EN|PL|UA)$/;

function pageTexts() {
  const body = read('index.html')
    .split('<body')[1]
    .replace(/<script.*?<\/script>/gs, '');
  const texts = [...body.matchAll(/>([^<]+)</g), ...body.matchAll(/aria-label="([^"]+)"/g)]
    .map(([, text]) => normalize(text))
    .filter((text) => text && !SAME_EVERYWHERE.test(text) && !/^(EN|PL|UA), /.test(text));
  return [...new Set(texts)];
}

/** Every sentence in quotes in the scripts that show texts. */
function scriptTexts() {
  const scripts = readdirSync(new URL('../js/', import.meta.url)).filter((name) =>
    ['live.js', 'live-session.js', 'main.js', 'media.js', 'playback.js'].includes(name),
  );
  return scripts.flatMap((name) =>
    [...read(`js/${name}`).matchAll(/'([A-Z1][^'\n]*[ …][^'\n]*)'/g)]
      .map(([, text]) => text)
      .filter(
        (text) =>
          !text.endsWith('failed:') && !text.endsWith('browser:') && !text.endsWith('unavailable:'),
      ),
  );
}

for (const [name, dictionary] of Object.entries({ pl, uk })) {
  test(`every text of the page has a translation: ${name}`, () => {
    const sources = [...pageTexts(), ...scriptTexts(), ...LINES.map(({ words }) => words)];
    assert.ok(sources.length > 100);
    assert.deepEqual(
      sources.filter((text) => !dictionary[text]),
      [],
    );
  });

  test(`translations keep the {places}: ${name}`, () => {
    const places = (text) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const [source, text] of Object.entries(dictionary))
      assert.deepEqual(places(text), places(source));
  });
}
