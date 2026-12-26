// The Last Ferry (src/game/run/ferry.js). It sails by itself on every machine; the host says where it is, how its hull
// is, who carries which cask and how far the star is, whenever that changes and twice a second. A guest who wants
// something done on board asks the host. Rowing one's own hero along is up to whoever plays them.
import { G } from '../../core/state.js';
import { AT, GOING, TASK, hearFerry, obey } from '../../game/run/ferry.js';
import { TURNS } from '../../game/run/ferry-sums.js';
import { link } from '../link.js';
import { guesting, hosting, session } from './session.js';
import { finish } from './journey.js';
import { hear, list, num, tellAll, tellHost } from './messages.js';

const words = (o) => Object.values(o);
const idOf = (hero) => (!hero ? null : hero === G.player ? link.me : hero.id);
const heroOf = (id) => (id === link.me ? G.player : session.friends.get(id) || null);
const short = (v) => +v.toFixed(3);

/** true: this player has to ask */
export function deck(task, i) {
  if (!guesting()) return false;
  tellHost('deck', { k: task, i });
  return true;
}

/** this player has begun to mend the hull, or has stopped */
export const mends = (on) => guesting() && tellHost('mends', { v: on ? 1 : 0 });

/** the ferry is lost, and the run with it for everybody. false when there is nobody to tell */
export function over() {
  if (!hosting()) return false;
  tellAll('over');
  finish();
  return true;
}

export function ferry(q) {
  if (!hosting()) return;
  tellAll('ferry', {
    x: short(q.s), // s and t are taken: every message carries its place and its kind
    g: q.go,
    p: short(q.pace),
    n: q.stop,
    h: q.hull.map(short),
    f: q.foes,
    c: q.casks.map((c) => [c.at, idOf(c.by), c.seep, short(c.full)]),
    u: q.spent.map(Number),
    w: q.wave,
    r: q.star ? [q.star.turn, short(q.star.done)] : null,
  });
}

hear('deck', { from: 'guest' }, (m, f) => {
  if (words(TASK).includes(m.k)) obey(f, m.k, Math.round(num(m.i, 0, 30)));
});

hear('mends', { from: 'guest' }, (m, f) => {
  f.mends = !!m.v;
});

hear('ferry', { from: 'host' }, (m) => {
  if (!words(GOING).includes(m.g)) return;
  hearFerry({
    s: num(m.x, 0, 400),
    go: m.g,
    pace: num(m.p, 0, 9),
    stop: Math.round(num(m.n, 0, 9)),
    hull: [0, 1, 2].map((i) => num(m.h?.[i], 0, 1, 1)),
    foes: num(m.f, 0, 99),
    casks: list(m.c, 8)
      .filter((c) => Array.isArray(c) && words(AT).includes(c[0]))
      .map(([at, by, seep, full]) => ({ at, by: heroOf(by), seep: Math.round(num(seep, -1, 30, -1)), full: num(full, 0, 1) })), // prettier-ignore
    spent: list(m.u, 30).map(Boolean),
    wave: num(m.w, 0, 999),
    star: Array.isArray(m.r) ? { turn: Math.round(num(m.r[0], 0, TURNS.length)), done: num(m.r[1], 0, 1) } : null,
  });
});
