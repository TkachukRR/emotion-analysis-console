// Chooses what the page shows: the live AI when its service answers, otherwise
// "Service unavailable" and a button that runs the sample session.

import { leaveLive, setUpLive, startLive } from './live.js';
import { leaveDemo, setUpDemo, showLastStep } from './playback.js';
import { checkService } from './service.js';

const status = document.getElementById('serviceStatus');
const serviceButton = document.getElementById('serviceButton');

let attempt = 0; // a late answer must not interrupt a demo started meanwhile

function setMode(mode) {
  document.body.dataset.mode = mode;
}

function showUnavailable({ code }) {
  leaveLive();
  setMode('demo');
  showLastStep();
  leaveDemo();
  status.textContent =
    code === 'daily-limit'
      ? 'Service unavailable: today’s free AI limit is used up. You can run the demo instead.'
      : 'Service unavailable. You can run the demo instead.';
  serviceButton.textContent = 'Try again';
  serviceButton.hidden = false;
}

async function connect() {
  attempt += 1;
  const current = attempt;
  serviceButton.disabled = true;
  status.textContent = 'Connecting to the AI service…';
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

setUpLive(showUnavailable);
setUpDemo(() => {
  attempt += 1;
  leaveLive();
  setMode('demo');
  status.textContent = '';
  serviceButton.textContent = 'Talk to the AI';
  serviceButton.hidden = false;
});
serviceButton.addEventListener('click', connect);
connect();
