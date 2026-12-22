// The time the camera or the microphone is on in a live conversation: phrases
// are heard, the face is scored in the browser and a countdown runs.

import { countDown } from './countdown.js';
import { watchFace } from './face.js';
import { setText } from './i18n.js';
import { listen } from './listener.js';
import { cameraVideo, microphoneStream, takePicture } from './media.js';

const SESSION_MINUTES = 10;
const PICTURE_DELAY = 700; // the face while speaking says more than before the first word

const timeBox = document.getElementById('liveTime');
const timeLeft = document.getElementById('liveTimeLeft');
const timeWarning = document.getElementById('liveTimeWarning');

/**
 * @typedef {object} SessionHandlers
 * @property {(facial: number[] | null) => void} onFace null when no face is visible
 * @property {(speaking: boolean) => void} onSpeaking
 * @property {(audio: Promise<string>, image: string | null) => void} onPhrase
 * @property {() => void} onDeaf the microphone cannot be read
 * @property {() => void} onTimeUp the session reached its time limit
 */

export class LiveSession {
  /** Whether the browser scores the face. If it cannot, the AI gets pictures. */
  faceInBrowser = true;
  #handlers;
  #stops;

  /** @param {SessionHandlers} handlers */
  constructor(handlers) {
    this.#handlers = handlers;
    const microphone = microphoneStream();
    const video = cameraVideo();
    this.#stops = [
      microphone && this.#hearPhrases(microphone),
      video && this.#followFace(video),
      this.#showTime(),
    ].filter(Boolean);
  }

  stop() {
    this.#stops.forEach((stop) => stop());
  }

  pictureForAi() {
    return this.faceInBrowser ? null : takePicture();
  }

  #followFace(video) {
    const { onFace } = this.#handlers;
    const stopWatching = watchFace(video, {
      onScores: onFace,
      onFailure: (error) => {
        console.warn('The face cannot be scored in the browser:', error);
        this.faceInBrowser = false;
      },
    });
    return () => {
      stopWatching();
      onFace(null);
    };
  }

  #hearPhrases(microphone) {
    const { onSpeaking, onPhrase, onDeaf } = this.#handlers;
    let picture = null;
    let pictureTimer = 0;
    const listening = listen(microphone, {
      onSpeaking: (speaking) => {
        clearTimeout(pictureTimer);
        onSpeaking(speaking);
        if (!speaking) return;
        picture = null;
        pictureTimer = setTimeout(() => (picture = this.pictureForAi()), PICTURE_DELAY);
      },
      onPhrase: (audio) => onPhrase(audio, picture ?? this.pictureForAi()),
    });
    listening.catch((error) => {
      console.warn('Listening failed:', error);
      onDeaf();
    });
    return () => {
      clearTimeout(pictureTimer);
      listening.then((stop) => stop()).catch(() => {});
    };
  }

  #showTime() {
    timeBox.hidden = false;
    const stopCountdown = countDown(SESSION_MINUTES, {
      onTick(time, lastMinute) {
        setText(timeLeft, 'Live session: {time} left', { time });
        setText(timeWarning, lastMinute ? '1 minute left, then the demo starts.' : '');
      },
      onEnd: this.#handlers.onTimeUp,
    });
    return () => {
      stopCountdown();
      timeBox.hidden = true;
      setText(timeWarning, '');
    };
  }
}
