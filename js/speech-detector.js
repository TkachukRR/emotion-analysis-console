// Decides from the loudness alone when a phrase starts and ends. Silence and
// weak noise never start one, so they are never sent to the AI.

const MARGIN = 12; // dB a voice must stand out from the room
const QUIETEST_VOICE = -48; // dBFS; anything below is noise even in a silent room
const SILENCE = -100;

const ROOM_SECONDS = 4; // how much of the past describes the room
const WARM_UP = 0.4;
const START_WINDOW = 0.16; // a click is shorter than this
const END_PAUSE = 1;
const MIN_VOICE = 0.35;
const MAX_PHRASE = 10;

export const loudness = (samples) => {
  const power = samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length;
  return power > 0 ? Math.max(SILENCE, 10 * Math.log10(power)) : SILENCE;
};

export class SpeechDetector {
  #frame;
  #levels = [];
  #phrase = null;

  /** @param {number} frame seconds between two calls of `hear` */
  constructor(frame) {
    this.#frame = frame;
  }

  /** The room's own noise: speech has gaps, so the quietest tenth is not speech. */
  #room() {
    const sorted = [...this.#levels].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 10)];
  }

  /**
   * Takes the loudness of the next frame.
   * @returns {'start' | 'end' | 'drop' | null} 'drop' ends a phrase too short to be speech
   */
  hear(level) {
    this.#levels.push(level);
    if (this.#levels.length > ROOM_SECONDS / this.#frame) this.#levels.shift();
    if (this.#levels.length < WARM_UP / this.#frame) return null;

    const threshold = Math.max(QUIETEST_VOICE, this.#room() + MARGIN);
    if (!this.#phrase) {
      const recent = this.#levels.slice(-Math.ceil(START_WINDOW / this.#frame));
      if (!recent.every((recentLevel) => recentLevel > threshold)) return null;
      this.#phrase = { length: recent.length, voice: recent.length, pause: 0 };
      return 'start';
    }

    const phrase = this.#phrase;
    const voiced = level > threshold;
    phrase.length += 1;
    phrase.voice += voiced ? 1 : 0;
    phrase.pause = voiced ? 0 : phrase.pause + 1;

    const paused = phrase.pause * this.#frame >= END_PAUSE;
    if (!paused && phrase.length * this.#frame < MAX_PHRASE) return null;
    this.#phrase = null;
    return phrase.voice * this.#frame >= MIN_VOICE ? 'end' : 'drop';
  }
}
