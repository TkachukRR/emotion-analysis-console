import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handle } from '../src/handler.js';

const ORIGIN = 'https://page.example';
const IMAGE = 'data:image/jpeg;base64,AAAA';
const AUDIO = 'data:audio/wav;base64,BBBB';

/** Stands in for Cloudflare's bindings and records what the models were asked. */
function fakeEnv({
  room = true,
  visitorAllowed = true,
  speech = 'I am tired',
  face = 0.9,
  fail = false,
  guess = { language: 'en', language_probability: 0.9 },
} = {}) {
  const calls = [];
  const spent = [];
  return {
    calls,
    spent,
    ALLOWED_ORIGIN: ORIGIN,
    VISITOR_LIMIT: { limit: async () => ({ success: visitorAllowed }) },
    DAILY_QUOTA: {
      idFromName: (name) => name,
      get: () => ({
        hasRoom: async () => room,
        take: async (cost) => room && Boolean(spent.push(cost)),
      }),
    },
    AI: {
      run: async (model, input) => {
        calls.push({ model, input });
        if (fail) throw new Error('out of neurons');
        if (model.includes('whisper')) return { text: speech, transcription_info: guess };
        if (model.includes('gemma'))
          return { choices: [{ message: { content: ' That sounds hard. ' } }] };
        const answers = Object.fromEntries(
          Object.entries(input.questions).map(([id, { instructions }]) => [
            id,
            { type: 'noul', noul: instructions.includes('face clearly visible') ? face : 0.256 },
          ]),
        );
        return { answers };
      },
    },
  };
}

const call = (env, path, { method = 'GET', body, origin = ORIGIN } = {}) =>
  handle(
    new Request(`https://api.example${path}`, {
      method,
      headers: origin ? { Origin: origin } : {},
      body: typeof body === 'object' ? JSON.stringify(body) : body,
    }),
    env,
  );
const analyse = (env, body) => call(env, '/analyse', { method: 'POST', body });

test('a recording with a picture gets scores for all three sources and a reply', async () => {
  const env = fakeEnv();
  const response = await analyse(env, {
    image: IMAGE,
    audio: AUDIO,
    history: [{ role: 'user', words: 'Hi' }],
  });
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  assert.equal(result.words, 'I am tired');
  assert.equal(result.reply, 'That sounds hard.');
  for (const source of ['facial', 'voice', 'text'])
    assert.deepEqual(result[source], Array(8).fill(26));
  assert.deepEqual(result.therapist, Array(5).fill(26));

  assert.equal(env.calls[0].input.audio, 'BBBB');
  const scored = env.calls.filter(({ model }) => model.includes('clef')).map(({ input }) => input);
  assert.equal(scored.length, 3);
  // No source may see another one's input.
  assert.ok(
    scored.some(({ images, audio, state }) => images && !audio && !state.includes('tired')),
  );
  assert.ok(
    scored.some(({ images, audio, state }) => audio && !images && !state.includes('tired')),
  );
  assert.ok(
    scored.some(
      ({ images, audio, state }) =>
        !images && !audio && state === 'Patient: Hi\nPatient: I am tired',
    ),
  );
});

const heardLanguages = (env) =>
  env.calls.filter(({ model }) => model.includes('whisper')).map(({ input }) => input.language);

test('the spoken language is recognised and answered in', async () => {
  const env = fakeEnv({ guess: { language: 'uk', language_probability: 0.6 } });
  const result = await (await analyse(env, { audio: AUDIO })).json();
  assert.equal(result.language, 'uk');
  assert.equal(result.languageSure, false);
  assert.deepEqual(heardLanguages(env), [undefined]);
  const { messages } = env.calls.find(({ model }) => model.includes('gemma')).input;
  assert.match(messages[0].content, /only in Ukrainian/);
});

test('a doubtful guess does not switch the language, a sure one does', async () => {
  const cases = [
    // guess, probability, so far, expected, asked again
    ['ru', 0.9, null, 'uk', true],
    ['ru', 0.99, 'uk', 'uk', true],
    ['pl', 0.5, 'uk', 'uk', true],
    ['pl', 0.95, 'uk', 'pl', false],
    ['en', 0.95, 'uk', 'en', false],
    ['ja', 0.4, null, 'en', true],
  ];
  for (const [language, language_probability, previous, expected, again] of cases) {
    const env = fakeEnv({ guess: { language, language_probability } });
    const result = await (await analyse(env, { audio: AUDIO, language: previous })).json();
    assert.equal(result.language, expected);
    assert.equal(result.languageSure, !again);
    assert.deepEqual(heardLanguages(env), again ? [undefined, expected] : [undefined]);
  }
});

test('a fuller answer takes more of the daily budget', async () => {
  const env = fakeEnv();
  await analyse(env, { text: 'Hi' });
  await analyse(env, { audio: AUDIO });
  await analyse(env, { audio: AUDIO, image: IMAGE });
  assert.deepEqual(env.spent, [20, 40, 55]);
});

test('text alone skips speech recognition and leaves face and voice empty', async () => {
  const env = fakeEnv();
  const result = await (await analyse(env, { text: 'Hello' })).json();

  assert.equal(env.calls.length, 2);
  assert.equal(result.words, 'Hello');
  assert.equal(result.facial, null);
  assert.equal(result.voice, null);
  assert.equal(result.text.length, 8);
});

test('a picture without a face gives no facial scores', async () => {
  const result = await (
    await analyse(fakeEnv({ face: 0.1 }), { text: 'Hello', image: IMAGE })
  ).json();
  assert.equal(result.facial, null);
});

test('silence is reported, not scored', async () => {
  const response = await analyse(fakeEnv({ speech: ' ' }), { audio: AUDIO });
  assert.equal(response.status, 422);
});

test('other sites are refused before any model runs', async () => {
  for (const origin of ['https://evil.example', null]) {
    const env = fakeEnv();
    const response = await call(env, '/analyse', { method: 'POST', body: { text: 'Hi' }, origin });
    assert.equal(response.status, 403);
    assert.equal(env.calls.length, 0);
  }
});

test('the visitor limit answers 429 with Retry-After', async () => {
  const env = fakeEnv({ visitorAllowed: false });
  const response = await analyse(env, { text: 'Hi' });
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('Retry-After'), '60');
  assert.equal(env.calls.length, 0);
});

test('the daily limit closes both routes', async () => {
  const env = fakeEnv({ room: false });
  for (const response of [await call(env, '/status'), await analyse(env, { text: 'Hi' })]) {
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: 'daily-limit' });
  }
  assert.equal(env.calls.length, 0);
});

test('a model failure is a 503 without details', async () => {
  const response = await analyse(fakeEnv({ fail: true }), { text: 'Hi' });
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: 'model-unavailable' });
});

test('bad input is refused before any model runs', async () => {
  const bodies = [
    '{',
    'null',
    {},
    { text: 5 },
    { text: '  ' },
    { text: 'Hi', language: 'ru' },
    { text: 'Hi', language: 'toString' },
    { audio: 'https://example.com/a.wav' },
    { text: 'Hi', image: 'data:image/svg+xml,x' },
  ];
  for (const body of bodies) {
    const env = fakeEnv();
    assert.equal((await analyse(env, body)).status, 400);
    assert.equal(env.calls.length, 0);
  }
  assert.equal(
    (await analyse(fakeEnv(), { text: 'Hi', image: `${IMAGE}${'A'.repeat(900_000)}` })).status,
    413,
  );
});

test('the browser preflight and the status check work', async () => {
  assert.equal((await call(fakeEnv(), '/analyse', { method: 'OPTIONS' })).status, 204);
  assert.equal((await call(fakeEnv(), '/status')).status, 200);
  assert.equal((await call(fakeEnv(), '/nope')).status, 404);
});
