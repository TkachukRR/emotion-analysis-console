// The live conversation on the page. With the microphone on it is hands-free:
// each phrase goes to the AI after a pause. Written answers work with or
// without it. The face is scored in the browser all the time; only if that
// fails does a picture go to the AI with each answer.

import { Conversation } from './conversation.js';
import { browserLanguages, interfaceLanguage, setText, translate } from './i18n.js';
import { LiveSession } from './live-session.js';
import { mediaOn, microphoneStream, turnOffMedia } from './media.js';
import { addLine, clearPanels, showPanels } from './panels.js';
import { analyse } from './service.js';

const GREETING = 'Hi, I’m HelenAI. How are you feeling today?';
const LISTENING = 'Listening. Speak, then pause for a second.';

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

let conversation = null;
let session = null; // while the camera or the microphone is on
let scores = {}; // the latest of each source
let events = {}; // see setUpLive

function updateScores(changed) {
  scores = { ...scores, ...changed };
  showPanels(scores);
}

/** Polish or Ukrainian if the interface or the browser knows it. English is everyone's default. */
const guessLanguage = () =>
  [interfaceLanguage(), ...browserLanguages()].find((code) => code !== 'en') ?? null;

function setWriting(enabled) {
  sendButton.disabled = !enabled;
  input.readOnly = !enabled;
}

function showIdle() {
  setText(status, microphoneStream() ? LISTENING : '');
}

function showAnswer({ words, reply, facial, voice, text, therapist }, turn) {
  addLine({ speaker: 'You', words, live: true });
  addLine({ speaker: 'HelenAI', words: reply, live: true });
  const faceInBrowser = session?.faceInBrowser ?? true;
  updateScores({ voice, text, therapist, ...(!faceInBrowser && { facial }) });
  showIdle();
  if (!turn.text) return;
  input.value = '';
  setWriting(true);
}

function startConversation() {
  return new Conversation(
    translate(GREETING),
    { analyse, guessLanguage },
    {
      onAnalysing: () => setText(status, 'Analysing your answer…'),
      onAnswer: showAnswer,
      onError(error, turn) {
        const message = RETRY_MESSAGES[error.code];
        if (!message) {
          events.onFailure(error);
          return false;
        }
        setText(status, message);
        if (turn.text) setWriting(true);
        return true;
      },
    },
  );
}

function startSession() {
  return new LiveSession({
    onFace: (facial) => updateScores({ facial }),
    onPhrase: (audio, image) => conversation.addPhrase(audio, image),
    onSpeaking(speaking) {
      if (conversation.busy) return;
      if (speaking) setText(status, 'Hearing you…');
      else showIdle();
    },
    onDeaf: () => setText(status, 'The microphone could not be read. You can write your answers.'),
    onTimeUp: () => events.onTimeUp(),
  });
}

/** Follows the camera and microphone: on means a session, off ends it. */
function followMedia() {
  if (form.hidden) return;
  session?.stop();
  session = mediaOn() ? startSession() : null;
  if (!session) conversation.dropPhrases();
  if (!conversation.busy) showIdle();
}

export function startLive() {
  // Turned on for the demo, where nothing is sent. Sending needs its own click.
  turnOffMedia();
  conversation = startConversation();
  scores = {};
  clearPanels();
  addLine({ speaker: 'HelenAI', words: GREETING });
  setText(status, '');
  setWriting(true);
  form.hidden = false;
}

export function leaveLive() {
  if (form.hidden) return;
  conversation.end();
  turnOffMedia();
  form.hidden = true;
}

/**
 * @param {object} handlers
 * @param {(error: Error) => void} handlers.onFailure the service stopped answering
 * @param {() => void} handlers.onTimeUp the session reached its time limit
 */
export function setUpLive(handlers) {
  events = handlers;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || sendButton.disabled) return;
    setWriting(false);
    conversation.addText(text, session?.pictureForAi() ?? null);
  });
  document.addEventListener('mediachange', followMedia);
}
