import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Conversation } from '../js/conversation.js';

const settled = () => new Promise((resolve) => setImmediate(resolve));

/** A conversation whose answers the test gives one by one. */
function setUp({ goesOn = true } = {}) {
  const asked = [];
  const answers = [];
  const errors = [];
  const conversation = new Conversation(
    'Hello',
    {
      analyse: (turn) => new Promise((resolve, reject) => asked.push({ turn, resolve, reject })),
      guessLanguage: () => 'pl',
    },
    {
      onAnalysing() {},
      onAnswer: (result) => answers.push(result.words),
      onError(error) {
        errors.push(error.code);
        return goesOn;
      },
    },
  );
  const answer = async (words, more = {}) => {
    asked.at(-1).resolve({ words, reply: `re: ${words}`, ...more });
    await settled();
  };
  const fail = async (code) => {
    asked.at(-1).reject(Object.assign(new Error(code), { code }));
    await settled();
  };
  return { conversation, asked, answers, errors, answer, fail };
}

const phrase = (name) => [Promise.resolve(name), null];

test('answers go one at a time, each with what was said before it', async () => {
  const { conversation, asked, answers, answer } = setUp();
  conversation.addText('one', null);
  conversation.addText('two', null);
  await settled();
  assert.equal(asked.length, 1);
  assert.equal(conversation.busy, true);

  await answer('one');
  assert.deepEqual(asked[1].turn.history, [
    { role: 'assistant', words: 'Hello' },
    { role: 'user', words: 'one' },
    { role: 'assistant', words: 're: one' },
  ]);

  await answer('two');
  assert.deepEqual(answers, ['one', 'two']);
  assert.equal(conversation.busy, false);
});

test('only the last eight lines are sent as history', async () => {
  const { conversation, asked, answer } = setUp();
  for (const words of ['a', 'b', 'c', 'd', 'e']) {
    conversation.addText(words, null);
    await settled();
    await answer(words);
  }
  conversation.addText('f', null);
  await settled();
  const { history } = asked.at(-1).turn;
  assert.equal(history.length, 8);
  assert.equal(history[0].words, 'b');
});

test('two phrases wait at most; written answers are never dropped', async () => {
  const { conversation, asked, answer } = setUp();
  for (const name of ['1', '2', '3', '4']) conversation.addPhrase(...phrase(name));
  conversation.addText('written', null);
  await settled();
  for (const words of ['1', '2', '3', 'written']) await answer(words);
  assert.deepEqual(
    asked.map(({ turn }) => turn.audio ?? turn.text),
    ['1', '2', '3', 'written'],
  );
});

test('turning the microphone off drops only the phrases that wait', async () => {
  const { conversation, asked, answer } = setUp();
  conversation.addText('first', null);
  conversation.addPhrase(...phrase('waiting'));
  conversation.addText('second', null);
  await settled();
  conversation.dropPhrases();
  await answer('first');
  await answer('second');
  assert.deepEqual(
    asked.map(({ turn }) => turn.text),
    ['first', 'second'],
  );
});

test('the guessed language is used until a phrase is recognised for sure', async () => {
  const { conversation, asked, answer } = setUp();
  const languages = [
    { language: 'en', languageSure: false },
    { language: 'uk', languageSure: true },
    { language: 'en', languageSure: false },
  ];
  for (const recognised of languages) {
    conversation.addPhrase(...phrase('words'));
    await settled();
    await answer('words', recognised);
  }
  assert.deepEqual(
    asked.map(({ turn }) => turn.language),
    ['pl', 'pl', 'uk'],
  );
});

test('after a problem with one answer the next one is sent', async () => {
  const { conversation, answers, errors, answer, fail } = setUp();
  conversation.addPhrase(...phrase('silence'));
  conversation.addPhrase(...phrase('words'));
  await settled();
  await fail('no-speech');
  await answer('words');
  assert.deepEqual(errors, ['no-speech']);
  assert.deepEqual(answers, ['words']);
});

test('too many answers in a minute empties the queue', async () => {
  const { conversation, asked, fail } = setUp();
  conversation.addPhrase(...phrase('1'));
  conversation.addPhrase(...phrase('2'));
  await settled();
  await fail('too-many-requests');
  assert.equal(asked.length, 1);
  assert.equal(conversation.busy, false);
});

test('an unavailable service ends the conversation', async () => {
  const { conversation, asked, errors, fail } = setUp({ goesOn: false });
  conversation.addText('one', null);
  conversation.addText('two', null);
  await settled();
  await fail('unreachable');
  assert.deepEqual(errors, ['unreachable']);
  assert.equal(asked.length, 1);
});

test('a result or an error that arrives after the end is ignored', async () => {
  for (const finish of ['answer', 'fail']) {
    const talk = setUp();
    talk.conversation.addText('late', null);
    await settled();
    talk.conversation.end();
    await talk[finish]('late');
    assert.deepEqual(talk.answers, []);
    assert.deepEqual(talk.errors, []);
  }
});
