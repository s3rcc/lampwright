// The messages that must arrive. Each kind is declared once with hear(), next to the code it belongs to: who may
// send it and when it counts. Whatever breaks those rules never reaches the game.
import { G } from '../../core/state.js';
import { clamp } from '../../core/utils.js';
import { link, all, send } from '../link.js';
import { session, on } from './session.js';

const table = new Map();
const QUEUE = 400;
let early = []; // about a place that does not stand yet

/**
 * from: 'host' only the host may say it, 'guest' only the host listens to it, 'any'.
 * when: 'always', 'live' during a shared run, 'place' only about the place we stand in (kept until it stands).
 */
export function hear(kind, { from = 'any', when = 'place' }, fn) {
  if (table.has(kind)) throw new Error(`two readers for message ${kind}`);
  table.set(kind, { from, when, fn });
}

function read(h, f, m) {
  if (h.when === 'place' && (m.s !== session.serial || !G.run)) return;
  h.fn(m, f);
}

export function receive(p, m) {
  const h = table.get(m.t);
  const f = session.friends.get(p.id);
  if (!h || !f) return;
  if (h.from === 'host' && p.id !== link.host) return;
  if (h.from === 'guest' && !link.isHost) return;
  if (h.when !== 'always' && !session.live) return;
  if (h.when === 'place' && session.waiting) {
    if (early.length < QUEUE) early.push([h, f, m]);
    return;
  }
  read(h, f, m);
}

/** the place stands: read what came too early */
export function catchUp() {
  for (const [h, f, m] of early.splice(0)) read(h, f, m);
}

on('run', () => {
  early = [];
});

// ------------------------------------------------------------ sending
const about = (kind, o) => ({ t: kind, s: session.serial, ...o });

export const tellAll = (kind, o) => all(about(kind, o));
export const tell = (f, kind, o) => send(f.peer, about(kind, o));
export const tellHost = (kind, o) => {
  const p = link.peers.get(link.host);
  if (p) send(p, about(kind, o));
};

// ------------------------------------------------------------ reading what a stranger's browser wrote
/** a number between two others, whatever was sent */
export const num = (v, lo, hi, d = 0) => clamp(Number.isFinite(v) ? v : d, lo, hi);
export const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
