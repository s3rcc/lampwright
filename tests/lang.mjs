// The words of the game, without a browser: node tests/lang.mjs
//   every tr('key') has a text, every text is used, the names in {braces} fit what the code passes,
//   other languages match English, and no sentence is left standing in the code.
import { parseAst } from 'vite';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d) =>
  readdirSync(d).flatMap((f) => {
    const p = join(d, f).replace(/\\/g, '/');
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const isText = (v) => typeof v === 'string' || (v && typeof v === 'object' && 'other' in v);
const flat = (o, at = '', out = {}) => {
  for (const k in o) {
    const key = at ? `${at}.${k}` : k;
    if (isText(o[k])) out[key] = o[k];
    else flat(o[k], key, out);
  }
  return out;
};

const read = (l) => {
  const out = {};
  for (const f of walk(`src/lang/${l}`)) Object.assign(out, flat(JSON.parse(readFileSync(f, 'utf8'))));
  return out;
};

const holes = (v) =>
  [
    ...new Set([...(typeof v === 'string' ? v : Object.values(v).join(' ')).matchAll(/\{(\w+)\}/g)].map((m) => m[1])),
  ].sort();

const bad = [];
const en = read('en');
const used = new Set();
const families = []; // tr(`errors.${code}`): everything under errors. counts as used
const NOT_TEXT = /^src\/(render|models|lang)\/|^src\/net\/codec|^src\/ui\/icons/;
// key names, selectors, drawing code and the like
const CODE = /^(Key[A-Z]|Digit|Arrow|L_)|["=;{}<>#]|^\.|^\s*[a-z-]+\s*$|^[A-Z]{1,5}\d?$|translate|rotate|scale|px\b/;
const PROSE = /[a-z]{2,},? [a-z]{2,}|^[A-Z][a-z]+( [A-Za-z]+)+|^[A-Z][a-z]{2,}[.!?:]?$/;
/** proper names of things in the browser, and messages only a developer sees */
const FINE = new Set(readFileSync('tests/lang-code.txt', 'utf8').split(/\r?\n/).filter(Boolean));

for (const f of walk('src').filter((q) => q.endsWith('.js') && !NOT_TEXT.test(q))) {
  const src = readFileSync(f, 'utf8');
  const where = (n) => `${f}:${src.slice(0, n.start).split('\n').length}`;
  const visit = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) {
      n.forEach(visit);
      return;
    }
    if (n.type === 'ImportDeclaration' || n.type === 'ThrowStatement') return;
    if (n.type === 'CallExpression' && (n.callee.name === 'tr' || n.callee.name === 'has')) {
      const [k, v] = n.arguments;
      if (k?.type === 'Literal') {
        used.add(k.value);
        if (!(k.value in en)) bad.push(`${where(n)} no text for ${k.value}`);
        else if (n.callee.name === 'tr' && (!v || v.type === 'ObjectExpression')) {
          const given = (v?.properties || []).map((p) => p.key?.name ?? p.key?.value);
          const open = v?.properties.some((p) => p.type === 'SpreadElement');
          const lost = holes(en[k.value]).filter((h) => !given.includes(h));
          if (lost.length && !open) bad.push(`${where(n)} ${k.value} needs {${lost}}`);
        }
      } else if (k?.type === 'TemplateLiteral') {
        families.push(new RegExp(`^${k.quasis.map((q) => q.value.raw.replace(/\./g, '\\.')).join('[^.]+')}$`));
      }
      visit(n.arguments.slice(1));
      return;
    }
    const say = (v) => {
      const s = v.trim();
      if (!CODE.test(s) && PROSE.test(s) && !FINE.has(s)) bad.push(`${where(n)} text in the code: ${s.slice(0, 70)}`);
    };
    if (n.type === 'Literal' && typeof n.value === 'string') say(n.value);
    if (n.type === 'TemplateLiteral') {
      const whole = n.quasis.map((q) => q.value.raw).join('\u0001');
      if (/<[a-z/]/.test(whole)) {
        for (const s of whole.replace(/<[^>]*>/g, '\n').split(/[\n\u0001]/)) if (/[A-Za-z]{3}/.test(s)) say(s);
      } else say(whole.replace(/\u0001/g, ' '));
    }
    for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') visit(n[k]);
  };
  visit(parseAst(src).body);
}

for (const k in en) if (!used.has(k) && !families.some((r) => r.test(k))) bad.push(`nobody says ${k}`);

for (const l of readdirSync('src/lang').filter((d) => d !== 'en' && statSync(`src/lang/${d}`).isDirectory())) {
  const own = read(l);
  const left = Object.keys(en).filter((k) => !(k in own)).length;
  if (left) console.log(`${l}: ${left} of ${Object.keys(en).length} texts not translated yet, shown in English`);
  for (const k in own) {
    if (!(k in en)) bad.push(`${l}: ${k} is not in English`);
    else if (String(holes(own[k])) !== String(holes(en[k])))
      bad.push(`${l}: ${k} fills {${holes(own[k])}}, not {${holes(en[k])}}`);
  }
}

console.log(bad.join('\n'));
console.log(`${Object.keys(en).length} texts, ${bad.length} problems`);
process.exitCode = bad.length ? 1 : 0;
