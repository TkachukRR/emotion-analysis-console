// Chooses what the page shows: the live AI when its service answers, otherwise
// "Service unavailable" and a button that runs the sample session.

import { setText, setUpLanguages } from './i18n.js';
import { leaveLive, setUpLive, startLive } from './live.js';
import { leaveDemo, setUpDemo, showLastStep, startDemo } from './playback.js';
import { checkService } from './service.js';

const status = document.getElementById('serviceStatus');
const serviceButton = document.getElementById('serviceButton');

let attempt = 0; // a late answer must not interrupt a demo started meanwhile

function setMode(mode) {
  document.body.dataset.mode = mode;
}

function showDemo(message, buttonText) {
  attempt += 1;
  leaveLive();
  setMode('demo');
  setText(status, message);
  setText(serviceButton, buttonText);
  serviceButton.hidden = false;
}

function showUnavailable({ code }) {
  showDemo(
    code === 'daily-limit'
      ? 'Service unavailable: today’s free AI limit is used up. You can run the demo instead.'
      : 'Service unavailable. You can run the demo instead.',
    'Try again',
  );
  showLastStep();
  leaveDemo();
}

/** The visitor is in the middle of a conversation, so the demo takes over by itself. */
function handleFailure(error) {
  if (error.code !== 'daily-limit') return showUnavailable(error);
  showDemo('Today’s free AI limit is used up. Showing the demo.', 'Try again');
  startDemo();
}

function endSession() {
  showDemo('Live session ended. Showing the demo.', 'Start a new live session');
  startDemo();
}

async function connect() {
  attempt += 1;
  const current = attempt;
  serviceButton.disabled = true;
  setText(status, 'Connecting to the AI service…');
  leaveDemo();
  try {
    await checkService();
    if (current !== attempt) return;
    setMode('live');
    status.textContent = '';
    serviceButton.hidden = true;
    startLive();
  } catch (error) {
    if (current === attempt) showUnavailable(error);
  } finally {
    serviceButton.disabled = false;
  }
}

setUpLanguages();
setUpLive({ onFailure: handleFailure, onTimeUp: endSession });
setUpDemo(() => showDemo('', 'Talk to the AI'));
serviceButton.addEventListener('click', connect);
connect();
