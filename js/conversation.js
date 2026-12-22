// The talk with the AI: one answer at a time, in order, each with what was said
// before it. No DOM here, so it can be tested in Node. A new conversation is a
// new object; the results that arrive after `end` are dropped.

const HISTORY = 8;
const MAX_WAITING = 2; // phrases said while an earlier one is analysed

/** @typedef {{ text?: string, audio?: Promise<string>, image: string | null }} Turn */

export class Conversation {
  #service;
  #handlers;
  #history;
  #waiting = [];
  #language = null; // of the last phrase that was recognised for sure
  #busy = false;
  #over = false;

  /**
   * @param {string} greeting what HelenAI said first
   * @param {object} service
   * @param {(turn: object) => Promise<object>} service.analyse
   * @param {() => string | null} service.guessLanguage used before the first sure phrase
   * @param {object} handlers
   * @param {() => void} handlers.onAnalysing
   * @param {(result: object, turn: Turn) => void} handlers.onAnswer
   * @param {(error: Error, turn: Turn) => boolean} handlers.onError false ends the conversation
   */
  constructor(greeting, service, handlers) {
    this.#history = [{ role: 'assistant', words: greeting }];
    this.#service = service;
    this.#handlers = handlers;
  }

  /** Whether an answer is being analysed. */
  get busy() {
    return this.#busy;
  }

  addText(text, image) {
    return this.#add({ text, image });
  }

  /** A phrase is dropped while too many earlier ones wait. */
  addPhrase(audio, image) {
    const phrases = this.#waiting.filter((turn) => turn.audio);
    if (phrases.length < MAX_WAITING) return this.#add({ audio, image });
  }

  /** Drops the phrases that wait; written answers stay. */
  dropPhrases() {
    this.#waiting = this.#waiting.filter((turn) => turn.text);
  }

  end() {
    this.#over = true;
    this.#waiting = [];
  }

  async #add(turn) {
    this.#waiting.push(turn);
    if (this.#busy) return;
    this.#busy = true;
    while (this.#waiting.length) await this.#send(this.#waiting.shift());
    this.#busy = false;
  }

  async #send(turn) {
    this.#handlers.onAnalysing();
    try {
      const result = await this.#service.analyse({
        text: turn.text,
        image: turn.image,
        audio: await turn.audio,
        language: this.#language ?? this.#service.guessLanguage(),
        history: this.#history,
      });
      if (this.#over) return;
      this.#remember(result);
      this.#handlers.onAnswer(result, turn);
    } catch (error) {
      if (this.#over) return;
      if (error.code === 'too-many-requests') this.#waiting = [];
      if (!this.#handlers.onError(error, turn)) this.end();
    }
  }

  #remember({ words, reply, language, languageSure }) {
    if (languageSure) this.#language = language;
    this.#history = [
      ...this.#history,
      { role: 'user', words },
      { role: 'assistant', words: reply },
    ].slice(-HISTORY);
  }
}
