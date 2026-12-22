// Which language was spoken. The speech model guesses it well for a long
// phrase, but takes a short Ukrainian one for Russian or Polish.

/** The languages of the conversation, by the code the speech model uses. */
export const LANGUAGES = { en: 'English', pl: 'Polish', uk: 'Ukrainian' };

// Guesses outside the list usually mean its closest relative.
const RELATIVES = { ru: 'uk', be: 'uk', cs: 'pl', sk: 'pl' };

const SURE = 0.7; // needed to believe a guess against the language spoken so far

/**
 * @param {{ language?: string, language_probability?: number }} guess the speech model's
 * @param {string | null} previous the language of the conversation so far
 * @returns {{ language: string, languageSure: boolean }} only a sure one should be sent as `previous` later
 */
export function spokenLanguage(guess, previous) {
  const { language, language_probability: probability = 0 } = guess ?? {};
  const known = Object.hasOwn(LANGUAGES, language);
  if (known && probability >= SURE) return { language, languageSure: true };
  const likely = previous ?? (known ? language : (RELATIVES[language] ?? 'en'));
  return { language: likely, languageSure: false };
}
