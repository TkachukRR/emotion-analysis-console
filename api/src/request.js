// Checks what the browser sent. Nothing here calls a model.

export const MAX_BODY = 900_000; // characters: 10 s of 16 kHz WAV and one small JPEG, in base64
const MAX_AUDIO = 480_000;
const MAX_IMAGE = 400_000;
const MAX_WORDS = 500;
const MAX_HISTORY = 8;

/** The languages of the page, by the code the speech model takes. */
export const LANGUAGES = { en: 'English', pl: 'Polish', uk: 'Ukrainian' };

export class BadRequest extends Error {}

function media(value, prefix, limit) {
  if (value == null) return null;
  if (typeof value !== 'string' || !value.startsWith(prefix)) throw new BadRequest(`Expected ${prefix}`);
  if (value.length > limit) throw new BadRequest('Recording or picture is too large');
  return value;
}

function words(value) {
  if (value == null) return '';
  if (typeof value !== 'string') throw new BadRequest('Text must be a string');
  return value.trim().slice(0, MAX_WORDS);
}

function language(value) {
  if (value == null) return null;
  if (!Object.hasOwn(LANGUAGES, value)) throw new BadRequest('Unknown language');
  return value;
}

/** Turns the request body into { image, audio, text, language, history }, or throws BadRequest. */
export function parseTurn(body) {
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    throw new BadRequest('Body must be JSON');
  }
  if (data === null || typeof data !== 'object') throw new BadRequest('Body must be an object');

  const turn = {
    image: media(data.image, 'data:image/jpeg;base64,', MAX_IMAGE),
    audio: media(data.audio, 'data:audio/wav;base64,', MAX_AUDIO),
    text: words(data.text),
    language: language(data.language),
    history: (Array.isArray(data.history) ? data.history : []).slice(-MAX_HISTORY).map((line) => ({
      role: line?.role === 'assistant' ? 'assistant' : 'user',
      words: words(line?.words),
    })),
  };
  if (!turn.audio && !turn.text) throw new BadRequest('Send a recording or a text');
  return turn;
}
