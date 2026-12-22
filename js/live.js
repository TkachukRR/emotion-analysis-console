// The live conversation: the visitor writes or records an answer, the AI
// scores it and replies.

import { microphoneStream, takePicture } from './media.js';
import { addLine, clearPanels, showPanels } from './panels.js';
import { MAX_SECONDS, record } from './recorder.js';
import { analyse } from './service.js';

const GREETING = 'Hi, I’m HelenAI. How are you feeling today?';
const HISTORY = 8;

// Problems with one answer; the conversation goes on. Anything else means
// the service itself is unavailable.
const RETRY_MESSAGES = {
  'too-many-requests': 'Too many answers in a minute. Wait a little and try again.',
  'no-speech': 'No speech was heard. Try again a little louder, or write your answer.',
  'bad-request': 'This answer could not be read. Try again.',
  'too-large': 'This recording is too long. Try a shorter one.',
};

const form = document.getElementById('answerForm');
const input = document.getElementById('answerText');
const sendButton = document.getElementById('answerSend');
const recordButton = document.getElementById('answerRecord');
const status = document.getElementById('answerStatus');

let history = [];
let recording = null;
let session = 0; // answers that arrive after the visitor left are dropped
let reportFailure = () => {};

function showRecordButton() {
  recordButton.hidden = !microphoneStream();
}

function setBusy(busy) {
  sendButton.disabled = busy;
  recordButton.disabled = busy;
  input.readOnly = busy;
}

async function send(answer) {
  const current = session;
  setBusy(true);
  status.textContent = 'Analysing your answer…';
  try {
    const result = await analyse({ ...answer, history });
    if (current !== session) return;
    addLine({ speaker: 'You', words: result.words });
    addLine({ speaker: 'HelenAI', words: result.reply });
    showPanels(result);
    history = [
      ...history,
      { role: 'user', words: result.words },
      { role: 'assistant', words: result.reply },
    ].slice(-HISTORY);
    input.value = '';
    status.textContent = '';
  } catch (error) {
    if (current !== session) return;
    const message = RETRY_MESSAGES[error.code];
    if (message) status.textContent = message;
    else reportFailure(error);
  } finally {
    if (current === session) setBusy(false);
  }
}

async function recordAnswer() {
  if (recording) return recording.stop();
  const current = session;
  const microphone = microphoneStream();
  let audio;
  let image;
  try {
    recording = record(microphone);
    recordButton.textContent = 'Stop and send';
    sendButton.disabled = true;
    status.textContent = `Recording, up to ${MAX_SECONDS} seconds…`;
    // The face while speaking says more than the face after the last word.
    const picture = setTimeout(() => (image = takePicture()), 1000);
    audio = await recording.finished;
    clearTimeout(picture);
    image ??= takePicture();
  } catch (error) {
    console.warn('Recording failed:', error);
    if (current === session) status.textContent = 'Recording failed. Try again or write your answer.';
  } finally {
    recording = null;
    recordButton.textContent = 'Record';
    sendButton.disabled = false;
  }
  if (current !== session) return;
  if (microphoneStream() !== microphone) {
    status.textContent = 'The microphone was turned off, so nothing was sent.';
    return;
  }
  if (audio) await send({ audio, image });
}

export function startLive() {
  session += 1;
  history = [{ role: 'assistant', words: GREETING }];
  clearPanels();
  addLine({ speaker: 'HelenAI', words: GREETING });
  status.textContent = '';
  setBusy(false);
  showRecordButton();
  form.hidden = false;
}

export function leaveLive() {
  session += 1;
  recording?.stop();
  form.hidden = true;
}

/** @param {(error: Error) => void} onFailure called when the service stops answering */
export function setUpLive(onFailure) {
  reportFailure = onFailure;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (text && !sendButton.disabled) send({ text, image: takePicture() });
  });
  recordButton.addEventListener('click', recordAnswer);
  document.addEventListener('mediachange', showRecordButton);
}
