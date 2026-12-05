// Centralised i18n. No external library. Translations are nested objects looked
// up with dotted keys, e.g. t('top-ten.setup.start'). Games register their own
// namespace (their id) through the game registry.
import { storage } from '../storage/index.js';

export const LANGS = ['fr', 'en'];
const STORAGE_KEY = 'lang';
const dictionaries = { fr: {}, en: {} };
const listeners = new Set();
let current = 'en';

/** Pick a supported language from navigator-style language tags. */
export function detectLang(tags = globalThis.navigator?.languages ?? [globalThis.navigator?.language]) {
  for (const tag of tags) {
    const base = String(tag ?? '').toLowerCase().split('-')[0];
    if (LANGS.includes(base)) return base;
  }
  return 'en'; // unsupported browser language -> English
}

/** Register translations. namespace '' merges at the root. */
export function registerTranslations(namespace, byLang) {
  for (const lang of LANGS) {
    if (!byLang[lang]) throw new Error(`Missing "${lang}" translations for "${namespace || 'root'}"`);
    if (namespace) dictionaries[lang][namespace] = byLang[lang];
    else Object.assign(dictionaries[lang], byLang[lang]);
  }
}

function lookup(lang, key) {
  let node = dictionaries[lang];
  for (const part of key.split('.')) {
    if (node == null || typeof node !== 'object' || !(part in node)) return undefined;
    node = node[part];
  }
  return node;
}

/** Translate a key. Strings support {name} placeholders. Arrays/objects are returned as-is. */
export function t(key, params) {
  let value = lookup(current, key);
  if (value === undefined) value = lookup(current === 'fr' ? 'en' : 'fr', key);
  if (value === undefined) return key;
  if (typeof value === 'string' && params) {
    return value.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
  }
  return value;
}

/** Pick the current language out of a data object like { fr: '...', en: '...' }. */
export function localized(obj) {
  return obj?.[current] ?? obj?.[current === 'fr' ? 'en' : 'fr'] ?? '';
}

export function getLang() {
  return current;
}

export function setLang(lang) {
  if (!LANGS.includes(lang)) throw new RangeError(`Unsupported language: ${lang}`);
  current = lang;
  storage.set(STORAGE_KEY, lang);
  applyDocumentLang();
  listeners.forEach((fn) => fn(lang));
}

/** Restore the stored language, or detect it from the browser. Does not notify. */
export function initLang() {
  const stored = storage.get(STORAGE_KEY);
  current = LANGS.includes(stored) ? stored : detectLang();
  applyDocumentLang();
  return current;
}

function applyDocumentLang() {
  if (globalThis.document) document.documentElement.lang = current;
}

export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
