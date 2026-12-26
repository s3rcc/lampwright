// Running text. A box of the interface never grows with what is written in it: a line that is too long for its place runs
// slowly from its beginning to its end and back, so that all of it can be read. The class .run is for one line, which
// runs sideways, and .runy for a few lines in a box of a set height, which run up and down.
import { G } from '../core/state.js';
import { topWindow } from './page.js';

/** px in a second, and how long the text rests at both ends, in seconds */
const SIDE = { speed: 32, rest: 1.8 };
const DOWN = { speed: 12, rest: 3.2 };
/** with reduced motion nothing slides: it turns over like a page, after so many seconds */
const PAGE = 3.6;

/** how far a text has run after s seconds. far: how much of it does not fit, all in px */
export function ranTo(s, far, { speed, rest }) {
  const way = far / speed;
  const q = s % (2 * (rest + way));
  if (q < rest) return 0;
  if (q < rest + way) return (q - rest) * speed;
  if (q < 2 * rest + way) return far;
  return Math.max(0, far - (q - 2 * rest - way) * speed);
}

/** the same without sliding. shows: how much is seen at a time */
export function turnedTo(s, far, shows) {
  const pages = Math.ceil(far / shows) + 1;
  return Math.min(far, (Math.floor(s / PAGE) % pages) * shows);
}

/** what each place said, and since when: a new text starts from its beginning */
const told = new WeakMap();
let running = [];

function look(now) {
  const m = topWindow();
  running = [];
  for (const e of m ? m.e.querySelectorAll('.run, .runy') : []) {
    const down = e.classList.contains('runy');
    const far = down ? e.scrollHeight - e.clientHeight : e.scrollWidth - e.clientWidth;
    if (far < 3) continue;
    const words = e.textContent;
    if (told.get(e)?.words !== words) told.set(e, { words, since: now });
    running.push({ e, down, far, shows: down ? e.clientHeight : e.clientWidth, since: told.get(e).since });
  }
}

function step(now) {
  for (const { e, down, far, shows, since } of running) {
    const s = (now - since) / 1000;
    const to = G.settings.reduced ? turnedTo(s, far, shows) : ranTo(s, far, down ? DOWN : SIDE);
    e[down ? 'scrollTop' : 'scrollLeft'] = to;
  }
}

/** called once, when the interface is built */
export function runTexts() {
  setInterval(() => look(performance.now()), 300);
  const frame = (now) => {
    if (running.length) step(now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
