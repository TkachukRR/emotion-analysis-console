// The live conversation. With the microphone on it is hands-free: each phrase
// goes to the AI after a pause. Written answers work with or without it. The
// face is scored in the browser all the time; only if that fails does a
// picture go to the AI with each answer.

import { countDown } from './countdown.js';
import { watchFace } from './face.js';
import { browserLanguages, interfaceLanguage, setText, translate } from './i18n.js';
import { listen } from './listener.js';
import { cameraVideo, mediaOn, microphoneStream, takePicture, turnOffMedia } from './media.js';
import { addLine, clearPanels, showPanels } from './panels.js';
import { analyse } from './service.js';

const GREETING = 'Hi, I’m HelenAI. How are you feeling today?';
const LISTENING = 'Listening. Speak, then pause for a second.';
const HISTORY = 8;
const SESSION_MINUTES = 10;
const MAX_WAITING = 2; // phrases said while an earlier one is analysed
const PICTURE_DELAY = 700; // the face while speaking says more than before the first word

// Problems with one answer; the conversation goes on. Anything else means
// the service itself is unavailable.
const RETRY_MESSAGES = {
  'too-many-requests': 'Too many answers in a minute. Wait a little and try again.',
  'no-speech': 'No words were heard. Try again a little louder, or write your answer.',
  'bad-request': 'This answer could not be read. Try again.',
  'too-large': 'This answer is too long. Try a shorter one.',
};

const form = document.getElementById('answerForm');
const input = document.getElementById('answerText');
const sendButton = document.getElementById('answerSend');
const status = document.getElementById('answerStatus');
const timeBox = document.getElementById('liveTime');
const timeLeft = document.getElementById('liveTimeLeft');
const timeWarning = document.getElementById('liveTimeWarning');

let conversation = 0; // answers that arrive after the visitor left are dropped
let history = [];
let scores = {}; // the latest of each source
let faceInBrowser = true;
let spoken = null; // the language of the last phrase that was recognised for sure
let waiting = [];
let analysing = false;
let stopSession = null;
let handlers = {};

const showIdle = () => {
  setText(status, microphoneStream() ? LISTENING : '');
};

/**
 * Before the first sure phrase: Polish or Ukrainian if the interface or the
 * browser knows it. English is everyone's default and says nothing.
 */
const likelyLanguage = () =>
  spoken ?? [interfaceLanguage(), ...browserLanguages()].find((code) => code !== 'en') ?? null;

function setWriting(enabled) {
  sendButton.disabled = !enabled;
  input.readOnly = !enabled;
}

/** @returns {Promise<boolean>} false when the service is unavailable and the conversation is over */
async function send(turn, current) {
  setText(status, 'Analysing your answer…');
  try {
    const { audio, ...rest } = turn;
    const result = await analyse({
      ...rest,
      audio: await audio,
      language: likelyLanguage(),
      history,
    });
    if (current !== conversation) return false;
    addLine({ speaker: 'You', words: result.words, live: true });
    addLine({ speaker: 'HelenAI', words: result.reply, live: true });
    scores = { ...result, facial: faceInBrowser ? scores.facial : result.facial };
    showPanels(scores);
    if (result.languageSure) spoken = result.language;
    history = [
      ...history,
      { role: 'user', words: result.words },
      { role: 'assistant', words: result.reply },
    ].slice(-HISTORY);
    if (turn.text) input.value = '';
    showIdle();
  } catch (error) {
    if (current !== conversation) return false;
    const message = RETRY_MESSAGES[error.code];
    if (!message) {
      handlers.onFailure(error);
      return false;
    }
    if (error.code === 'too-many-requests') waiting = [];
    setText(status, message);
  }
  if (turn.text) setWriting(true);
  return true;
}

/** One answer at a time, so each reply knows what was said before it. */
async function enqueue(turn) {
  waiting.push(turn);
  if (analysing) return;
  analysing = true;
  const current = conversation;
  while (waiting.length && (await send(waiting.shift(), current)));
  if (current === conversation) analysing = false;
}

const pictureForAi = () => (faceInBrowser ? null : takePicture());

function followFace(video) {
  faceInBrowser = true;
  const stopWatching = watchFace(video, {
    onScores(facial) {
      scores = { ...scores, facial };
      showPanels(scores);
    },
    onFailure(error) {
      console.warn('The face cannot be scored in the browser:', error);
      faceInBrowser = false;
    },
  });
  return () => {
    stopWatching();
    faceInBrowser = true;
    scores = { ...scores, facial: null };
    showPanels(scores);
  };
}

function hearPhrases(microphone) {
  let picture = null;
  let pictureTimer = 0;
  const listening = listen(microphone, {
    onSpeaking(speaking) {
      clearTimeout(pictureTimer);
      if (!speaking) {
        if (!analysing) showIdle();
        return;
      }
      if (!analysing) setText(status, 'Hearing you…');
      picture = null;
      pictureTimer = setTimeout(() => (picture = pictureForAi()), PICTURE_DELAY);
    },
    onPhrase(audio) {
      const phrases = waiting.filter((turn) => turn.audio);
      if (phrases.length < MAX_WAITING) enqueue({ audio, image: picture ?? pictureForAi() });
    },
  });
  listening.catch((error) => {
    console.warn('Listening failed:', error);
    setText(status, 'The microphone could not be read. You can write your answers.');
  });
  return () => {
    clearTimeout(pictureTimer);
    listening.then((stop) => stop()).catch(() => {});
  };
}

function startSession() {
  const microphone = microphoneStream();
  const stopListening = microphone ? hearPhrases(microphone) : () => {};
  const video = cameraVideo();
  const stopFace = video ? followFace(video) : () => {};
  timeBox.hidden = false;
  const stopCountdown = countDown(SESSION_MINUTES, {
    onTick(time, lastMinute) {
      setText(timeLeft, 'Live session: {time} left', { time });
      const warning = lastMinute ? '1 minute left, then the demo starts.' : '';
      setText(timeWarning, warning);
    },
    onEnd: () => handlers.onTimeUp(),
  });
  if (!analysing) showIdle();
  return () => {
    stopListening();
    stopFace();
    stopCountdown();
    timeBox.hidden = true;
    setText(timeWarning, '');
  };
}

/** Follows the camera and microphone: on means a session, off ends it. */
function followMedia() {
  if (form.hidden) return;
  stopSession?.();
  stopSession = mediaOn() ? startSession() : null;
  if (stopSession) return;
  waiting = waiting.filter((turn) => turn.text);
  if (!analysing) setText(status, '');
}

export function startLive() {
  // Turned on for the demo, where nothing is sent. Sending needs its own click.
  turnOffMedia();
  conversation += 1;
  spoken = null;
  history = [{ role: 'assistant', words: translate(GREETING) }];
  scores = {};
  waiting = [];
  analysing = false;
  clearPanels();
  addLine({ speaker: 'HelenAI', words: GREETING });
  setText(status, '');
  setWriting(true);
  form.hidden = false;
}

export function leaveLive() {
  if (form.hidden) return;
  conversation += 1;
  turnOffMedia();
  form.hidden = true;
}

/**
 * @param {object} events
 * @param {(error: Error) => void} events.onFailure the service stopped answering
 * @param {() => void} events.onTimeUp the session reached its time limit
 */
export function setUpLive(events) {
  handlers = events;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || sendButton.disabled) return;
    setWriting(false);
    enqueue({ text, image: pictureForAi() });
  });
  document.addEventListener('mediachange', followMedia);
}
