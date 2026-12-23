// The chat box. Lines live on this page only: nothing is stored anywhere, and closing the room clears them.
import { input } from '../../core/input.js';
import { link, named } from '../../net/link.js';
import { say } from '../../net/coop/index.js';
import { tr } from '../../lang/index.js';
import { ui } from '../ui.js';
import { $ } from '../parts.js';

const KEEP = 40; // lines
const SHOWN = 12000; // ms before a line fades while nobody is typing
const PACE = [5, 5000]; // lines in so many ms

let box = null; // the panel it lives in
let missed = 0;
let log = null;
let line = null;
let sent = [];
export let typing = false;

export function talk(on) {
  if (typing === on) return;
  typing = on;
  box.el.classList.toggle('typing', on);
  box.peek(on ? Infinity : 0);
  read();
  if (on) {
    input.clear();
    line.focus();
  } else {
    line.blur();
  }
}

/** nothing is unread while the box is open */
function read() {
  if (!box.folded) missed = 0;
  box.count(missed || '');
}

/** name '' is the game speaking. Text from others is only ever put in as text, never as markup */
export function add(name, text, mine) {
  const e = document.createElement('p');
  if (name) {
    const b = document.createElement('b');
    b.textContent = name;
    if (mine) b.className = 'mine';
    e.append(b, ' ');
  } else {
    e.className = 'sys';
  }
  e.append(text);
  log.append(e);
  while (log.children.length > KEEP) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
  if (name && !mine) missed++;
  read();
  setTimeout(() => e.classList.add('old'), SHOWN);
}

export function clear() {
  talk(false);
  log.replaceChildren();
  missed = 0;
  read();
}

function post(e) {
  e.preventDefault();
  const t = line.value.trim();
  line.value = '';
  talk(false);
  if (!t) return;
  const now = performance.now();
  sent = sent.filter((q) => now - q < PACE[1]);
  if (sent.length >= PACE[0]) {
    add('', tr('online.hud.tooFast'));
    return;
  }
  sent.push(now);
  say(t);
  add(named(), t, true);
}

/** a key pressed while playing with friends, not while a menu is open or something is being written */
export const onKey = (code, f) =>
  addEventListener('keydown', (e) => {
    if (e.code !== code || e.repeat || !link.on || ui.busy || typing) return;
    if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    e.preventDefault();
    f();
  });

export function init(panel) {
  box = panel;
  const root = box.el;
  $('.pn-h', root).addEventListener('click', read);
  log = $('.log', root);
  line = $('input', root);
  $('form', root).onsubmit = post;
  $('[data-n=talk]', root).onclick = () => talk(true);
  line.onblur = () => talk(false);
  line.onkeydown = (e) => {
    if (e.key === 'Escape') talk(false);
    e.stopPropagation();
  };
  onKey('Enter', () => talk(true));
}
