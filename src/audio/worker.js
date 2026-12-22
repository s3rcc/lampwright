// Renders samples off the main thread. Send {want: [keys]}: the newest list goes first, finished keys are skipped.
import { INST, PERC, note, hitOf, hall } from './instruments.js';
import { TAKES, effect, bed } from './effects.js';
let queue = []; const done = new Set(); let busy = false;
const send = (k, take, chs) => postMessage({ k, take, chs }, chs.map((c) => c.buffer));
function make(k) {
  const [a, b] = k.split('/');
  if (a === 'fx') for (let i = 0; i < TAKES[b]; i++) send(k, i, effect(b, i)); else if (a === 'bed') send(k, 0, bed(b)); else if (a === 'hall') send(k, 0, b === 'big' ? hall(2.6, 0.02) : hall(0.9, 0.006, 1.4));
  else if (a[0] === '#') for (let i = 0; i < PERC[a.slice(1)].n; i++) send(k, i, hitOf(a.slice(1), i)); else for (let i = 0; i < INST[a].rr; i++) send(k, i, note(a, +b, i));
}
const next = () => { const k = queue.shift(); if (!k) { busy = false; return; } if (!done.has(k)) { done.add(k); make(k); } setTimeout(next, 0); };
onmessage = ({ data }) => { for (const k of data.drop || []) done.delete(k); if (data.want) queue = data.want.filter((k) => !done.has(k)); if (!busy && queue.length) { busy = true; next(); } };
