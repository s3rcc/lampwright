// The shape of the code: who may know whom. The layers themselves are checked by eslint.config.js.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { expect, test } from 'vitest';

const SRC = join(import.meta.dirname, '../../src');
const name = (file) => relative(SRC, file).replaceAll('\\', '/');

const files = readdirSync(SRC, { recursive: true })
  .filter((f) => f.endsWith('.js'))
  .map((f) => join(SRC, f));
// read once: on a busy disk, reading them again in every test took longer than a test may. Git on Windows ends lines its own way
const code = new Map(files.map((f) => [f, readFileSync(f, 'utf8').replaceAll('\r\n', '\n')]));

const graph = new Map(
  files.map((file) => {
    const imports = code.get(file).matchAll(/^(?:import|export|\})[^;'"]*['"](\.[^'"]+\.js)['"]/gm);
    return [name(file), [...imports].map((m) => name(join(dirname(file), m[1])))];
  }),
);

/** every circle of imports, once */
function circles() {
  const found = [];
  const state = new Map();
  const path = [];
  const visit = (file) => {
    state.set(file, 'open');
    path.push(file);
    for (const next of graph.get(file) || []) {
      if (state.get(next) === 'open') found.push([...path.slice(path.indexOf(next)), next].join(' -> '));
      else if (!state.has(next)) visit(next);
    }
    path.pop();
    state.set(file, 'done');
  };
  for (const file of graph.keys()) if (!state.has(file)) visit(file);
  return found;
}

test('imports are found', () => {
  expect(graph.get('main.js').length).toBeGreaterThan(20);
});

test('no file imports itself in a circle', () => {
  expect(circles()).toEqual([]);
});

/** names a file exports: declared one by one, several in a row, or in braces */
function exportsOf(text) {
  const names = new Set();
  for (const [, list] of text.matchAll(/^export (?:const )?\{([^}]*)\}/gm)) {
    for (const n of list.split(',')) names.add(n.trim().split(' as ').pop());
  }
  for (const [, n] of text.matchAll(/^export (?:async )?(?:function\*?|class) ([\w$]+)/gm)) names.add(n);
  for (const [, line] of text.matchAll(/^export (?:const|let) (.*(?:(?<=,)\n {2}.*)*)/gm)) {
    for (const [, n] of line.matchAll(/(?:^|, |,\n {2})([\w$]+)(?= =|,|;|$)/g)) names.add(n);
  }
  return names;
}

test('everything imported by name is exported there', () => {
  const exported = new Map(files.map((f) => [f, exportsOf(code.get(f))]));
  const missing = [];
  for (const file of files) {
    const imports = code.get(file).matchAll(/^import (?:\w+, )?\{([^}]*)\} from '(\.[^']+\.js)'/gm);
    for (const [, list, from] of imports) {
      for (const wanted of list.split(',').map((n) => n.trim().split(' as ')[0])) {
        if (wanted && !exported.get(join(dirname(file), from))?.has(wanted)) {
          missing.push(name(file) + ': ' + wanted + ' from ' + from);
        }
      }
    }
  }
  expect(missing).toEqual([]);
});

test('a callback is news (core/events.js), not a function hung on G', () => {
  const hung = files.filter((f) => /\bG\.on[A-Z]\w* ?(=[^=]|\?\.\()/.test(code.get(f)));
  expect(hung.map(name)).toEqual([]);
});

test('G.player is set only where a hero is made', () => {
  // it used to be swapped for a friend while a foe was thinking; now foes have e.target, and helpers take the hero
  const setters = files.filter((f) => /\bG\.player ?=[^=]/.test(code.get(f)));
  expect(setters.map(name).sort()).toEqual(['game/checkpoint.js', 'game/hub.js', 'game/run/new-run.js']);
});

test('every field described in types.js is still used', () => {
  const all = files
    .filter((f) => !f.endsWith('types.js'))
    .map((f) => code.get(f))
    .join('\n');
  const words = new Set(all.match(/[A-Za-z_]\w*/g));
  const described = readFileSync(join(SRC, 'game/types.js'), 'utf8').matchAll(/@property \{.*\} \[?(\w+)/g);
  expect([...described].map((m) => m[1]).filter((field) => !words.has(field))).toEqual([]);
});

test('the guides name only files that exist', () => {
  const root = join(SRC, '..');
  const skills = readdirSync(join(root, '.claude/skills')).map((s) => `.claude/skills/${s}/SKILL.md`);
  const guides = ['AGENTS.md', 'ARCHITECTURE.md', 'SKILLS.md', ...skills];
  const missing = guides.flatMap((guide) =>
    [...readFileSync(join(root, guide), 'utf8').matchAll(/(?<![\w/-])(?:src|tests|tools|public|\.claude)\/[\w/.-]*\w/g)]
      .map((m) => m[0])
      .filter((path) => !existsSync(join(root, path)))
      .map((path) => `${guide}: ${path}`),
  );
  expect(missing).toEqual([]);
});
