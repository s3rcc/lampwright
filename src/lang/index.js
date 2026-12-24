// Every word a player can read lives in src/lang/<language>/*.json; the code only names it: tr('run.shop.leave').
//   {name}                       is filled in from the second argument: tr('ui.end.fell', { name })
//   { "one": …, "other": … }     picks the right form for the number n: tr('ui.title.runs', { n: 3 })
// A new language is a new folder with the same files; what is missing there is shown in English.
// The language is read once, when the page loads, so tables may call tr() while they are being built.
const STORE = 'lampwright.lang';

/** folders under src/lang, by the name their readers use */
export const LANGS = { en: 'English' };

const join = (files) => Object.assign({}, ...Object.values(files));
const english = join(import.meta.glob('./en/*.json', { eager: true, import: 'default' }));
const others = import.meta.glob(['./*/*.json', '!./en/*.json'], { import: 'default' });

const wanted = () => {
  try {
    const own = localStorage.getItem(STORE);
    if (own in LANGS) return own;
  } catch {
    /* no storage: go by the browser */
  }
  return globalThis.navigator?.languages?.map((l) => l.split('-')[0]).find((l) => l in LANGS) || 'en';
};

export const lang = wanted();
if (globalThis.document) document.documentElement.lang = lang;

let words = english;
if (lang !== 'en') {
  const mine = Object.keys(others).filter((f) => f.startsWith(`./${lang}/`));
  words = join(await Promise.all(mine.map((f) => others[f]())));
}

const forms = new Intl.PluralRules(lang);
const find = (from, key) => key.split('.').reduce((o, k) => o?.[k], from);
const fill = (s, v) => (v ? s.replace(/\{(\w+)\}/g, (all, k) => (k in v ? v[k] : all)) : s);

export const has = (key) => (find(words, key) ?? find(english, key)) !== undefined;

export function tr(key, v) {
  let s = find(words, key) ?? find(english, key);
  if (s && typeof s === 'object' && 'other' in s) s = s[forms.select(v?.n ?? 0)] ?? s.other;
  if (typeof s === 'string') return fill(s, v);
  if (import.meta.env.DEV) console.error(`no text for ${key}`);
  return key;
}

/** a number the way readers of this language write it */
export const num = (v) => v.toLocaleString(lang === 'en' ? 'en-GB' : lang);

const small = new Intl.NumberFormat(lang === 'en' ? 'en-GB' : lang, { notation: 'compact', maximumFractionDigits: 1 });
/** the same where there is no room: 12.3k */
export const compact = (v) => small.format(v);

// Names such as 'The Smithy' change inside an English sentence. Other languages give names as they are.
const EN = lang === 'en';
/** a label: 'Smithy' */
export const short = (name) => (EN ? name.replace('The ', '') : name);
/** in the middle of a sentence: 'the Smithy' */
export const within = (name) => (EN ? name.replace('The ', 'the ') : name);
const NAMED = /^(The|Vesper|Groth|Hesk|Ossuar|Vharok|Cinder|Rime|Ormgrath|Ygrith|Orrhal)/;
/** a foe in the middle of a sentence: 'the Colossus', 'a Husk', but 'Vesper' */
export const someone = (name) =>
  !EN || NAMED.test(name) ? within(name) : `${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name}`;

/** takes effect when the page has loaded again */
export function speakLanguage(l) {
  localStorage.setItem(STORE, l);
  location.reload();
}
