// The language of the interface. The English text is the key, so index.html
// stays readable and complete without JavaScript.

import { pl } from './i18n/pl.js';
import { uk } from './i18n/uk.js';

const DICTIONARIES = { en: {}, pl, uk };
const STORAGE_KEY = 'language';
const LABEL = 'aria-label';

const normalize = (text) => text.replace(/\s+/g, ' ').trim();

let language = 'en';
const texts = new WeakMap(); // text node or labelled element → { source, values }

export const interfaceLanguage = () => language;

/** The browser's languages that the page has, most wanted first. */
export const browserLanguages = () =>
  navigator.languages
    .map((tag) => tag.split('-')[0])
    .filter((code) => Object.hasOwn(DICTIONARIES, code));

/** Fills {name} places after translating. */
export function translate(source, values = {}) {
  const text = DICTIONARIES[language][source] ?? source;
  return text.replace(/\{(\w+)\}/g, (_, name) => values[name]);
}

/** Puts a translated text into the element and keeps it translated when the language changes. */
export function setText(element, source, values) {
  const text = translate(source, values);
  if (element.textContent !== text) element.textContent = text;
  if (element.firstChild) texts.set(element.firstChild, { source, values });
}

function translatePage() {
  const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (nodes.nextNode()) {
    const node = nodes.currentNode;
    const source = normalize(node.data);
    if (!source || node.parentElement.closest('script, [translate="no"]')) continue;
    if (!texts.has(node)) texts.set(node, { source });
    const known = texts.get(node);
    const [start] = node.data.match(/^\s*/);
    const [end] = node.data.match(/\s*$/);
    node.data = start + translate(known.source, known.values) + end;
  }
  for (const element of document.querySelectorAll(`[${LABEL}]:not([translate="no"])`)) {
    if (!texts.has(element)) texts.set(element, { source: element.getAttribute(LABEL) });
    element.setAttribute(LABEL, translate(texts.get(element).source));
  }
  document.title = translate('AI Real Time Emotions Analysis Console');
  document.documentElement.lang = language;
}

function setLanguage(code) {
  language = code;
  translatePage();
  for (const button of document.querySelectorAll('.languages button')) {
    button.setAttribute('aria-pressed', String(button.lang === code));
  }
}

/** The visitor's earlier choice, else the browser's language, else English. */
function firstLanguage() {
  let saved = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage is blocked; the choice lasts until the page is closed.
  }
  return Object.hasOwn(DICTIONARIES, saved ?? '') ? saved : (browserLanguages()[0] ?? 'en');
}

export function setUpLanguages() {
  for (const button of document.querySelectorAll('.languages button')) {
    button.addEventListener('click', () => {
      setLanguage(button.lang);
      try {
        localStorage.setItem(STORAGE_KEY, button.lang);
      } catch {
        // See firstLanguage.
      }
    });
  }
  setLanguage(firstLanguage());
}
